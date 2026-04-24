/* observer.js */
import { scrapeAndSave } from "./scrapeTurn.js";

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
                    if (!(node instanceof Element)) return;
                    checkForResponseCompletion(node);
                    checkForNewChat(node, liveView);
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
 * Detects Gemini returning to fresh-chat state while an archive is open.
 *
 * @param {Element} liveView
 */
function checkForNewChat(liveView) {
    const archiveView = document.querySelector("#archiveView");
    if (!(archiveView instanceof HTMLElement)) return;
    if (archiveView.style.display !== "block") return;

    if (!hasFreshChatMarker(liveView)) return;

    const hasLiveTurns = Boolean(
        liveView.querySelector(".conversation-container"),
    );

    if (hasLiveTurns) return;

    window.dispatchEvent(
        new CustomEvent("gemini-history-swap", {
            detail: { mode: "RESET_TO_LIVE", reason: "new-chat" },
        }),
    );
}

/**
 * @param {Element} liveView
 * @returns {boolean}
 */
function hasFreshChatMarker(liveView) {
    return Boolean(
        liveView.querySelector(
            ".zero-state-container, .human-review-disclosure-container",
        ),
    );
}
