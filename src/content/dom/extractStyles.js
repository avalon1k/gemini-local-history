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
        return selectorMatchesRoot(rule.selectorText, root) ? rule.cssText : "";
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
 * Does at least one selector in *selector* match *root* or a descendant of it?
 * – Handles selector lists (`a, b, c`).
 * – Strips pseudo‑elements (but keeps pseudo‑classes).
 * @param {string} selectorText - The raw selector list (may contain commas).
 * @param {HTMLElement} root - The element to test against.
 * @returns {boolean} true if any part of the selector list matches root or a child.
 */
function selectorMatchesRoot(selectorText, root) {
    if (!selectorText) return false;

    // 1. Split, clean, and discard empty parts.
    stripPseudoElements(selectorText); // remove ::before, ::after, etc.
    stripInteractivePseudoClasses(selectorText); // remove :hover, :active (invalid for static DOM matching)

    // 2. If nothing usable remains -> false.
    if (selectorText.length === 0) return false;

    // 3. Fast‑track universal and global scope selectors
    if (isGlobalSelector(selectorText)) return true;

    try {
        // a) Does the root itself match any selector?
        if (root.matches(selectorText)) return true;

        // b) Does any descendant match?  One traversal is enough.
        return Boolean(root.querySelector(selectorText));
    } catch {
        return false;
    }
}

/**
 * Removes interactive pseudo‑classes from a CSS selector string.
 * @param {string} selector
 * @returns {string}
 */
function stripInteractivePseudoClasses(selector) {
    const interactive =
        /:(hover|active|focus(-visible|-within)?|checked|disabled|enabled|indeterminate|placeholder-shown|user-invalid|required|optional|in-range|out-of-range|playing|paused|muted|target|open|default)\b/gi;
    return selector.replace(interactive, "").trim();
}

/**
 * Remove only **pseudo‑elements** from a selector string.
 * Pseudo‑classes (e.g., :hover, :focus-visible) are left intact.
 * @param {string} selector
 * @returns {string}
 */
function stripPseudoElements(selector) {
    // Legacy single‑colon pseudo‑elements (before/after) + modern double‑colon ones.
    // Functional pseudo‑elements such as ::part() are also covered.
    return selector
        .replace(
            /::?(before|after|first-line|first-letter|selection|backdrop|placeholder|marker|file-selector-button)(?![a-zA-Z-])/gi,
            "",
        )
        .trim();
}

/**
 * Returns true if the selector is a "global" scope
 * @param {string} selector
 * @returns {boolean}
 */
function isGlobalSelector(selector) {
    return ["*", "html", "body", ":root"].includes(selector);
}

/**
 * Returns true if the selector contains a pseudo‑class that must be evaluated
 * to locate the element.
 * @param {string} selector
 */
function hasRelationalPseudoClass(selector) {
    return /:(has|not|is|where|nth-child|nth-last-child|nth-of-type|nth-last-of-type|first-child|last-child|only-child|only-of-type|first-of-type|last-of-type|empty)\b/i.test(
        selector,
    );
}

/**
 * Returns the right‑most compound selector of a full selector.
 *
 * Stop points (when we are at top level):
 *   - whitespace (space, tab, newline)
 *   - '+', '>', '~'
 *   - ')' or ']'
 *
 * Quote handling and back‑slash escaping are required so that stop
 * characters appearing inside strings are ignored.
 *
 * @param {string} selector
 * @returns {string}
 */
function getRightmostCompoundSelector(selector) {
    if (typeof selector !== "string") return "";
    selector = selector.trim();

    let depth = 0; // nesting of ( ) and [ ]
    let quote = null; // current quote character, if any
    let escaped = false; // previous char was a backslash

    for (let i = selector.length - 1; i >= 0; i--) {
        const ch = selector[i];

        // ---- run escaped chars -------------------------------------------------
        if (escaped) {
            escaped = false;
            continue;
        }
        if (ch === "\\") {
            escaped = true;
            continue;
        }

        // ---- run quoted strings --------------------------------------------------
        if (quote) {
            if (ch === quote) quote = null; // closing quote
            continue; // ignore everything inside quotes
        }
        if (ch === '"' || ch === "'") {
            quote = ch; // opening quote
            continue;
        }

        // ---- run brackets / parentheses -----------------------------------------
        if (ch === ")" || ch === "]") {
            depth++;
            continue;
        }
        if (ch === "(" || ch === "[") {
            depth--;
            continue;
        }

        // ---- stop condition (only when we are at top level) ---------------
        if (depth === 0) {
            // whitespace (descendant combinator)
            // child / sibling combinators
            if (/\s/.test(ch) || ch === ">" || ch === "+" || ch === "~") {
                return selector.slice(i + 1);
            }
        }
    }

    // No outer combinator found → the whole selector is the right‑most one
    return selector;
}
