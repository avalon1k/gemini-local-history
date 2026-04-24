/* observer.js */
import { saveChatTurn, saveStyleBundle } from "../db.js";

// Track processed turn containers so the same completed turn is not saved twice.
const processedTurns = new WeakSet();

/**
 * Initializes the MutationObserver to watch for Gemini response completion.
 */
export function initObserver() {
    const setupInterval = setInterval(() => {
        const liveView = document.querySelector("#liveView");
        if (!liveView) return;

        clearInterval(setupInterval);

        const observer = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                if (!mutation.addedNodes.length) continue;

                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType !== Node.ELEMENT_NODE) return;
                    checkForResponseCompletion(node);
                });
            }
        });

        observer.observe(liveView, {
            childList: true,
            subtree: true,
        });

        console.log("Gemini Local History: Observer initialized.");
    }, 100);
}

/**
 * Detects whether a newly added node indicates a completed model response.
 * We use thumb-up-button as the completion signal, then resolve the enclosing
 * turn container and save that turn exactly once.
 *
 * @param {Element} node
 */
async function checkForResponseCompletion(node) {
    const thumbBtn =
        node.tagName === "THUMB-UP-BUTTON"
            ? node
            : node.querySelector("thumb-up-button");

    if (!thumbBtn) return;

    const turnContainer = thumbBtn.closest(".conversation-container");
    if (!turnContainer) return;

    if (processedTurns.has(turnContainer)) return;
    processedTurns.add(turnContainer);

    await scrapeAndSave(turnContainer);
}

/**
 * TODO:
 * Compute a stable fingerprint string for the current Gemini DOM/CSS version.
 *
 * @param {Element} turnContainer
 * @returns {string}
 */
function computeFingerprint(turnContainer) {
    return "";
}

/**
 * Extracts the relevant CSS rules for the current turn subtree.
 *
 * @param {Element} turnContainer
 * @returns {{ fingerprint: string, cssText: string }}
 */
function extractStyleBundle(turnContainer) {
    const fingerprint = computeFingerprint(turnContainer);
    const cssBuffer = [];

    const subtreeRoot = turnContainer;
    const readableSheets = Array.from(document.styleSheets);

    function processRule(rule) {
        if (rule.type === CSSRule.STYLE_RULE) {
            const selector = rule.selectorText;
            if (!selector) return;

            try {
                if (
                    subtreeRoot.querySelector(selector) ||
                    subtreeRoot.matches(selector)
                ) {
                    cssBuffer.push(rule.cssText);
                }
            } catch {
                // Ignore selectors querySelector/matches cannot evaluate.
            }

            return;
        }

        if (rule.cssRules && rule.cssRules.length) {
            const nestedBuffer = [];

            for (const childRule of Array.from(rule.cssRules)) {
                const before = cssBuffer.length;
                processNestedRule(childRule, nestedBuffer);
                const after = nestedBuffer.length;
                if (after > before || nestedBuffer.length) {
                    // no-op; handled below
                }
            }

            if (!nestedBuffer.length) return;

            if (rule.conditionText) {
                cssBuffer.push(
                    `@media ${rule.conditionText} {\n${nestedBuffer.join("\n")}\n}`,
                );
            } else {
                cssBuffer.push(rule.cssText);
            }
        }
    }

    function processNestedRule(rule, buffer) {
        if (rule.type === CSSRule.STYLE_RULE) {
            const selector = rule.selectorText;
            if (!selector) return;

            try {
                if (
                    subtreeRoot.querySelector(selector) ||
                    subtreeRoot.matches(selector)
                ) {
                    buffer.push(rule.cssText);
                }
            } catch {
                // Ignore selectors querySelector/matches cannot evaluate.
            }

            return;
        }

        if (rule.cssRules && rule.cssRules.length) {
            const nestedBuffer = [];

            for (const childRule of Array.from(rule.cssRules)) {
                processNestedRule(childRule, nestedBuffer);
            }

            if (!nestedBuffer.length) return;

            if (rule.conditionText) {
                buffer.push(
                    `@media ${rule.conditionText} {\n${nestedBuffer.join("\n")}\n}`,
                );
            } else {
                buffer.push(rule.cssText);
            }
        }
    }

    for (const sheet of readableSheets) {
        let rules;

        try {
            rules = Array.from(sheet.cssRules || []);
        } catch {
            continue;
        }

        for (const rule of rules) {
            processRule(rule);
        }
    }

    return {
        fingerprint,
        cssText: cssBuffer.join("\n"),
    };
}

/**
 * Extracts a completed turn from the conversation container and saves it.
 *
 * @param {Element} turnContainer
 */
async function scrapeAndSave(turnContainer) {
    const userQueryNode = turnContainer.querySelector("user-query");
    const modelResponseNode = turnContainer.querySelector("model-response");

    if (!userQueryNode || !modelResponseNode) {
        console.warn("Gemini Local History: Missing turn nodes.");
        return;
    }

    const queryLines = userQueryNode.querySelectorAll(".query-text-line");
    let promptText = Array.from(queryLines)
        .map((line) => line.innerText.trim())
        .join("\n")
        .trim();

    if (!promptText) {
        const queryTextDiv = userQueryNode.querySelector(".query-text");
        if (queryTextDiv) {
            const clone = queryTextDiv.cloneNode(true);
            clone.querySelector(".cdk-visually-hidden")?.remove();
            promptText = clone.innerText.trim();
        }
    }

    const title =
        promptText.substring(0, 35) + (promptText.length > 35 ? "..." : "");

    const clonedTurn = turnContainer.cloneNode(true);

    clonedTurn
        .querySelectorAll("user-query .action-button-container")
        .forEach((el) => {
            el.style.visibility = "hidden";
            el.style.pointerEvents = "none";
        });

    clonedTurn.querySelectorAll("message-actions").forEach((el) => {
        el.style.visibility = "hidden";
        el.style.pointerEvents = "none";
    });

    clonedTurn.querySelectorAll(".response-container-header").forEach((el) => {
        el.style.visibility = "hidden";
        el.style.pointerEvents = "none";
    });

    const { fingerprint, cssText } = extractStyleBundle(turnContainer);

    const turnData = {
        prompt: promptText,
        response: modelResponseNode.innerText.trim(),
        outerHtml: clonedTurn.outerHTML,
        plaintext: `${promptText}\n\n${modelResponseNode.innerText}`,
    };

    try {
        if (fingerprint && cssText) {
            await saveStyleBundle(fingerprint, cssText);
        }

        await saveChatTurn(window.location.href, title, turnData, fingerprint);

        window.dispatchEvent(
            new CustomEvent("gemini-history-real-url-updated", {
                detail: { url: window.location.href },
            }),
        );

        const bc = new BroadcastChannel("gemini_local_history");
        bc.postMessage({ type: "SYNC_HISTORY", url: window.location.href });
        bc.close();

        console.log("Gemini Local History: Turn saved successfully.");
    } catch (err) {
        console.error("Gemini Local History: Failed to save turn:", err);
    }
}
