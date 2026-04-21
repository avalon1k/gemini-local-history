// import { saveChatTurn } from "../db.js";

// We use a WeakSet to track DOM nodes we've already processed.
// This is memory-efficient as it allows the nodes to be garbage collected.
const processedResponses = new WeakSet();

/**
 * Initializes the MutationObserver to watch for Gemini's response completion.
 */
export function initObserver() {
    const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
            // We look for added nodes - specifically the action buttons
            // that signify the model has finished its stream.
            if (mutation.addedNodes.length) {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        checkForResponseCompletion(node);
                    }
                });
            }
        }
    });

    // Start observing the body for deep changes
    observer.observe(document.body, {
        childList: true,
        subtree: true,
    });
}

/**
 * Checks if the added node contains the 'thumbs-up' trigger.
 * @param {Element} node
 */
async function checkForResponseCompletion(node) {
    // We target the thumb-up-button as our "Done" signal.
    const thumbBtn =
        node.querySelector("thumb-up-button") ||
        (node.tagName === "THUMB-UP-BUTTON" ? node : null);

    if (thumbBtn) {
        const modelResponse = thumbBtn.closest("model-response");

        // Ensure we found the parent and haven't scraped it yet
        if (modelResponse && !processedResponses.has(modelResponse)) {
            processedResponses.add(modelResponse);
            await scrapeAndSave(modelResponse);
        }
    }
}

/**
 * Extracts the HTML and saves it to Dexie.
 * @param {Element} modelResponseNode
 */
async function scrapeAndSave(modelResponseNode) {
    // 1. Identify the pair: Current response and its preceding user query
    const userQueryNode = modelResponseNode.previousElementSibling;

    if (!userQueryNode || userQueryNode.tagName !== "USER-QUERY") {
        console.warn(
            "Gemini Local History: Could not find matching user-query.",
        );
        return;
    }

    // 2. Clean Extraction of Prompt Text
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
    const url = window.location.href;

    // 3. Construct the Modular HTML using the template
    // We create a temporary element to assemble our "Clean Turn"
    const tempContainer = document.createElement("div");
    tempContainer.innerHTML = `<div class="conversation-container message-actions-hover-boundary ng-star-inserted" style="min-height: auto;"></div>`;
    const turnWrapper = tempContainer.firstElementChild;

    // Inject the real outerHTML of the query and response into our clean wrapper
    turnWrapper.innerHTML =
        userQueryNode.outerHTML + modelResponseNode.outerHTML;

    const turnData = {
        prompt: promptText,
        response: modelResponseNode.innerText.trim(),
        // We save the wrapper + the query + the response as a single unit
        innerHtml: turnWrapper.outerHTML,
        plaintext: `${promptText}\n\n${modelResponseNode.innerText}`,
    };

    try {
        // 4. Save to Dexie
        await saveChatTurn(url, title, turnData);

        // 5. Broadcast to other tabs
        const bc = new BroadcastChannel("gemini_local_history");
        bc.postMessage({ type: "SYNC_HISTORY", url: url });
        bc.close();

        console.log("Gemini Local History: Turn saved successfully.");
    } catch (err) {
        console.error("Gemini Local History: Failed to save turn:", err);
    }
}
