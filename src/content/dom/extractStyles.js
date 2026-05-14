/* extractStyles.js */

/**
 * Extracts the CSS text of every rule that matches *root* or any element inside it.
 * @param {CSSStyleSheet} sheet  – a stylesheet that the caller has already verified
 *                                is not CORS‑restricted.
 * @param {HTMLElement}   root   – the element whose subtree we care about.
 * @returns {string}                – concatenated matching rules (empty string if none).
 */
export function extractRelevantRules(sheet, root) {
    /** @type {CSSRule[]} */
    let rules = [];
    try {
        rules = Array.from(sheet.cssRules);
    } catch (err) {
        // Defensive (should never happen as caller guards)
        console.warn(
            "Gemini Local History: CORS error in extractRelevantRules().",
            err,
        );
        return "";
    }

    /** @type {string[]} */
    const cssParts = [];

    for (const rule of rules) {
        const txt = extractRule(rule, root);
        if (txt) cssParts.push(txt);
    }

    return cssParts.length ? cssParts.join("\n") : "";
}

/**
 * Recursively returns the CSS text for *rule* if it (or any of its children)
 * matches *root*. Returns an empty string when there is no match.
 * @param {CSSRule}      rule
 * @param {HTMLElement}  root
 * @returns {string | ""}           – CSS text or "".
 */
function extractRule(rule, root) {
    // ---------- 1. @import – ignored (handled in the parent stylesheet) ----------
    if (rule instanceof CSSImportRule) {
        return "";
    }

    // ---------- 2. Accept all @keyframes & @font-face rules (just to be safe) ----------
    if (rule instanceof CSSKeyframesRule || rule instanceof CSSFontFaceRule) {
        return rule.cssText;
    }

    // ---------- 4. Simple style rule ----------
    if (rule instanceof CSSStyleRule) {
        return selectorTextAppliesToRoot(rule.selectorText, root)
            ? rule.cssText
            : "";
    }

    // ---------- 4. Grouping at‑rules (media, supports, container, layer, …) ----------
    if (isGroupingRule(rule)) {
        // Build the inner CSS without creating a temporary array.
        let nestedCss = "";
        for (let i = 0; i < rule.cssRules.length; i++) {
            const childTxt = extractRule(rule.cssRules[i], root);
            if (childTxt) nestedCss += childTxt + "\n";
        }
        nestedCss = nestedCss.trimEnd(); // drop the final newline

        return nestedCss ? rebuildGroupingRule(rule, nestedCss) : "";
    }

    // Anything else (font‑face) is irrelevant for my use cases
    return "";
}

/**
 * Re‑creates the textual representation of a grouping rule (e.g. @media …) with
 * the extracted *nestedCss* placed inside.
 * @param {CSSGroupingRule} rule
 * @param {string}          nestedCss   – already trimmed.
 * @returns {string}
 */
function rebuildGroupingRule(rule, nestedCss) {
    // Preserve the original header exactly as the browser emitted it.
    const headerEnd = rule.cssText.indexOf("{");
    const header =
        headerEnd !== -1 ? rule.cssText.slice(0, headerEnd).trim() : "";

    return `${header} {\n${nestedCss}\n}`;
}

/**
 * Returns true if *rule* can contain nested rules.
 * Using `instanceof CSSGroupingRule` is the most reliable test; the fallback
 * guards older browsers that lack the class.
 * @param {CSSRule} rule
 * @returns {rule is CSSGroupingRule}
 */
function isGroupingRule(rule) {
    return (
        rule instanceof CSSGroupingRule ||
        ("cssRules" in rule && !(rule instanceof CSSStyleRule))
    );
}

/**
 * Does at least one selector in selectorText match *root* or a descendant of it?
 * – Handles selector lists (`a, b, c`).
 * – Strips pseudo‑elements (but keeps pseudo‑classes).
 * @param {string} selectorText - The raw selector list (may contain commas).
 * @param {HTMLElement} root - The element to test against.
 * @returns {boolean} true if any part of the selector list matches root or a child.
 */
function selectorTextAppliesToRoot(selectorText, root) {
    if (!selectorText) return false;

    let cleaned;

    cleaned = stripPseudoElements(selectorText); // remove ::before, ::after, etc.
    cleaned = stripInteractivePseudoClasses(cleaned); // remove :hover, :active (invalid for static DOM matching)

    // 2. If nothing usable remains -> false.
    if (cleaned.length === 0) return false;

    // 3. Fast‑track universal and global scope selectors
    if (hasGlobalSelector(cleaned)) return true;

    try {
        // a) Does the selectorText apply to root?
        if (root.matches(cleaned)) return true;

        // b) Does the selectorText apply to any descendants?
        return Boolean(root.querySelector(cleaned));
    } catch {
        return false;
    }
}

/**
 * Removes interactive pseudo‑classes from selectorText
 * @param {string} selectorText
 * @returns {string}
 */
function stripInteractivePseudoClasses(selectorText) {
    const interactive =
        /:(hover|active|focus(-visible|-within)?|checked|disabled|enabled|indeterminate|placeholder-shown|user-invalid|required|optional|in-range|out-of-range|playing|paused|muted|target|open|default)\b/gi;
    return selectorText.replaceAll(interactive, "").trim();
}

/**
 * Remove only **pseudo‑elements** from selectorText.
 * Pseudo‑classes (e.g., :hover, :focus-visible) are left intact.
 * @param {string} selectorText
 * @returns {string}
 */
function stripPseudoElements(selectorText) {
    // Legacy single‑colon pseudo‑elements (before/after) + modern double‑colon ones.
    // Functional pseudo‑elements such as ::part() are also covered.
    return selectorText
        .replaceAll(
            /::?(before|after|first-line|first-letter|selection|backdrop|placeholder|marker|file-selector-button)(?![a-zA-Z-])/gi,
            "",
        )
        .trim();
}

/**
 * Returns true if the selectorText has a "global" selector
 * NOTE: intentionally skips '*'. It will be caught on .matches() or .querySelector() later.
 *
 * @param {string} selectorText
 * @returns {boolean}
 */
function hasGlobalSelector(selectorText) {
    // Defensive: try block so we don't fail on malformed selectorText
    try {
        if (document.documentElement.matches(selectorText)) return true; // this is :root & html
        if (document.body.matches(selectorText)) return true;
    } catch {
        return false;
    }
    return false;
}
