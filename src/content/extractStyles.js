/* extractStyles.js */

/**
 * Extracts CSS rules that match at least one element inside root.
 *
 * @param {Element} root
 * @returns {{ cssText: string }}
 */
export function extractStyles(root) {
    /** @type {string[]} */
    const cssParts = [];
    // walk all styleSheets
    for (const sheet of Array.from(document.styleSheets)) {
        let rules;

        try {
            rules = Array.from(sheet.cssRules || []);
        } catch {
            continue; // If the sheet cannot be read, skip it.;
        }

        for (const rule of rules) {
            // build the buffer
            const cssText = extractRule(rule, root);
            if (cssText) cssParts.push(cssText);
        }
    }

    return {
        cssText: cssParts.join("\n"),
    };
}

/**
 * Extracts a rule if it matches root or contains matching nested rules.
 *
 * @param {CSSRule} rule
 * @param {Element} root
 * @returns {string}
 */
function extractRule(rule, root) {
    // Normal rules
    if (rule instanceof CSSStyleRule) {
        return selectorMatchesRoot(rule.selectorText, root) ? rule.cssText : "";
        /* cssText returns the FULL rule.
         * example: ".button { margin: 10px; }" */
    }

    // At-rules
    if (isGroupingRule(rule)) {
        const nestedCss = Array.from(rule.cssRules || [])
            .map((childRule) => extractRule(childRule, root)) // Recurse
            .filter(Boolean) // remove the "" from the map on failed extractRule()s
            .join("\n");

        if (!nestedCss) return "";

        // If there IS nestedCss
        return rebuildGroupingRule(rule, nestedCss);
    }

    return "";
}

/**
 * Returns true if the rule can contain nested rules.
 *
 * @param {CSSRule} rule
 * @returns {rule is CSSGroupingRule}
 */
function isGroupingRule(rule) {
    return "cssRules" in rule;
}

/**
 * @param {string} selector
 * @param {Element} root
 * @returns {boolean}
 */
function selectorMatchesRoot(selector, root) {
    if (!selector) return false;

    const selectors = selector
        .split(",")
        .map((s) => stripPseudoElements(s.trim()))
        .filter(Boolean);

    return selectors.some((candidate) => {
        try {
            return (
                root.matches(candidate) ||
                Boolean(root.querySelector(candidate))
            );
        } catch {
            return false;
        }
    });
}

/**
 * @param {string} selector
 * @returns {string}
 */
function stripPseudoElements(selector) {
    return selector
        .replace(/::[a-zA-Z-]+(\([^)]*\))?/g, "")
        .replace(
            /:(before|after|first-line|first-letter|selection|backdrop|placeholder|marker|file-selector-button)/g,
            "",
        )
        .trim(); // Just to be safe!
}

/**
 * Rebuilds nested at-rules while preserving the condition/header.
 *
 * @param {CSSGroupingRule} rule
 * @param {string} nestedCss
 * @returns {string}
 */
function rebuildGroupingRule(rule, nestedCss) {
    if ("conditionText" in rule && typeof rule.conditionText === "string") {
        const name = getAtRuleName(rule);
        return `${name} ${rule.conditionText} {\n${nestedCss}\n}`;
    }

    return rule.cssText;
}

/**
 * @param {CSSRule} rule
 * @returns {string}
 */
function getAtRuleName(rule) {
    if (rule instanceof CSSMediaRule) return "@media";
    if (rule instanceof CSSSupportsRule) return "@supports";
    // Safely checking for the rule
    if (globalThis.CSSContainerRule && rule instanceof CSSContainerRule) {
        return "@container";
    }
    return rule.cssText.split("{")[0].trim();
}
