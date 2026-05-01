/* extractStyles.js */
import { createElementFromTemplate } from "content/core/utils.js"; // for loading bar template
import * as Templates from "content/core/templates.js";

/**
 * Extracts CSS rules that match at least one element inside root.
 * @param {HTMLElement} root
 * @returns {{ cssText: string }}
 */
export function extract(root) {
    if (!(root instanceof HTMLElement)) {
        console.error(
            "Gemini Local History: Extraction failed - root is not an HTMLElement.",
        );
        return { cssText: "" };
    }

    /** @type {string[]} */
    const cssParts = [];
    const sheets = Array.from(document.styleSheets);

    // walk all styleSheets
    for (const sheet of sheets) {
        let rules;

        try {
            rules = Array.from(sheet.cssRules || []);
        } catch (err) {
            // This happens often with cross-origin stylesheets (CORS)
            continue;
        }

        for (const rule of rules) {
            const cssText = extractRule(rule, root);
            if (cssText) cssParts.push(cssText);
        }
    }

    const finalCss = cssParts.join("\n");

    if (!finalCss) {
        console.warn(
            "Gemini Local History: extraction complete, but no matching CSS rules were found.",
        );
    }

    return {
        cssText: finalCss,
    };
}

/**
 * Extracts a rule if it matches root or contains matching nested rules.
 * @param {CSSRule} rule
 * @param {HTMLElement} root
 * @returns {string}
 */
function extractRule(rule, root) {
    // Normal rules
    if (rule instanceof CSSStyleRule) {
        return selectorMatchesRoot(rule.selectorText, root) ? rule.cssText : "";
    }

    // At-rules
    if (isGroupingRule(rule)) {
        const nestedCss = Array.from(rule.cssRules || [])
            .map((childRule) => extractRule(childRule, root)) // Recurse
            .filter(Boolean)
            .join("\n");

        if (!nestedCss) return "";

        return rebuildGroupingRule(rule, nestedCss);
    }

    return "";
}

/**
 * Returns true if the rule can contain nested rules.
 * @param {CSSRule} rule
 * @returns {rule is CSSGroupingRule}
 */
function isGroupingRule(rule) {
    return "cssRules" in rule;
}

/**
 * @param {string} selector
 * @param {HTMLElement} root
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
        } catch (err) {
            // This can happen with complex or non-standard selectors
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
        .trim();
}

/**
 * Rebuilds nested at-rules while preserving the condition/header.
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

    // @ts-ignore - CSSContainerRule might not be in all TS environments yet
    if (globalThis.CSSContainerRule && rule instanceof CSSContainerRule) {
        return "@container";
    }

    return rule.cssText.split("{")[0].trim();
}

/**
 * Injects CSS into the document head for the archive view.
 * @param {string} cssText
 * @returns {void}
 */
export function injectArchiveStyles(cssText) {
    let style = document.querySelector("#archiveStyle");

    if (!style) {
        style = document.createElement("style");
        style.id = "archiveStyle";
        document.head.appendChild(style);
    }

    if (!cssText) {
        console.warn(
            "Gemini Local History: injectArchiveStyles called with empty text.",
        );
    }

    style.textContent = cssText;
}

/**
 * Clears the archive style block.
 * @returns {void}
 */
export function removeArchiveStyles() {
    const style = document.querySelector("#archiveStyle");
    if (style) {
        style.textContent = "";
    } else {
        console.warn(
            "Gemini Local History: removeArchiveStyles() called but #archiveStyle not found.",
        );
    }
}

/**
 * UI Helper: Shows the archive view and hides the live view.
 * @param {HTMLElement} liveView
 * @param {HTMLElement} archiveView
 * @returns {void}
 */
export function showArchiveView(liveView, archiveView) {
    liveView.style.display = "none";
    archiveView.classList.add("glh-visible");
}

/**
 * UI Helper: Shows the live view and hides the archive view.
 * @param {HTMLElement} liveView
 * @param {HTMLElement} archiveView
 * @returns {void}
 */
export function showLiveView(liveView, archiveView) {
    archiveView.classList.remove("glh-visible");
    archiveView.style.display = "none";
    liveView.style.display = "contents";
}

/**
 * UI Helper: Toggles the visibility of the Gemini input container.
 * @param {boolean} show
 * @returns {void}
 */
export function toggleInputArea(show) {
    const inputAreaContainer = document.querySelector("input-container"); // maybe add a Selector for this?
    if (!(inputAreaContainer instanceof HTMLElement)) {
        console.warn(
            "Gemini Local History: Could not find input-container to toggle.",
        );
        return;
    }

    if (show) {
        inputAreaContainer.classList.remove("glh-hidden");
    } else if (!show) {
        inputAreaContainer.classList.add("glh-hidden");
    }
}

/**
 * @param {HTMLElement} liveView
 */
export function toggleLoadingBar(liveView) {
    const existingBarWrapper = document.querySelector(
        ".glh-progress-bar-wrapper",
    );

    if (!existingBarWrapper) {
        const barWrapper = createElementFromTemplate(
            Templates.Views.GLH_PROGRESS_BAR_WRAPPER,
        );

        liveView.insertAdjacentElement("beforebegin", barWrapper);
        setTimeout(() => {
            barWrapper.remove();
        }, 400);
    }
}
