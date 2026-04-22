import { saveChatTurn } from "../db.js";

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
 * Extracts a completed turn from the conversation container and saves it.
 *
 * @param {Element} turnContainer
 */
async function scrapeAndSave(turnContainer) {
    const userQueryNode = turnContainer.querySelector("user-query");
    const modelResponseNode = turnContainer.querySelector("model-response");

    if (!userQueryNode || !modelResponseNode) {
        console.warn(
            "Gemini Local History: Could not find user-query/model-response in turn container.",
        );
        return;
    }

    // Clean extraction of prompt text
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

    // Build a clean saved turn wrapper from the actual live nodes.
    const tempContainer = document.createElement("div");
    tempContainer.innerHTML =
        '<div class="conversation-container message-actions-hover-boundary" style="min-height: auto;"></div>';

    const turnWrapper = tempContainer.firstElementChild;
    turnWrapper.innerHTML =
        userQueryNode.outerHTML + modelResponseNode.outerHTML;

    const turnData = {
        prompt: promptText,
        response: modelResponseNode.innerText.trim(),
        innerHtml: turnWrapper.outerHTML,
        plaintext: `${promptText}\n\n${modelResponseNode.innerText}`,
    };

    try {
        await saveChatTurn(window.location.href, title, turnData);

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
