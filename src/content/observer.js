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
                    checkForNewChat(liveView);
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
