import { getChatEntries } from "../db.js";

let liveView = null;
let archiveView = null;
let inputArea = null;
let isInitialized = false;

/**
 * Initializes the renderer by waiting for Gemini's stable chat host.
 * We do not wait for .conversation-container anymore because that does not
 * exist on a fresh load and is only a single turn node, not the live chat root.
 */
export function initRenderer() {
    if (isInitialized) return;

    const setupInterval = setInterval(() => {
        const chatHistoryHost = document.querySelector("#chat-history");

        if (!chatHistoryHost) return;

        const scroller = chatHistoryHost.querySelector(
            'infinite-scroller[data-test-id="chat-history-container"]',
        );

        if (!scroller) return;

        clearInterval(setupInterval);
        performStageSetup(chatHistoryHost);
        isInitialized = true;
    }, 100);
}

/**
 * Creates:
 *
 * <div id="liveView">
 *   <infinite-scroller ... />
 *   <div class="autosuggest-scrim"></div> // untouched if present
 * </div>
 *
 * <div id="archiveView" hidden></div>
 *
 * We hide/show whole views instead of trying to wrap individual turn nodes.
 *
 * @param {HTMLElement} chatHistoryHost - #chat-history
 * @param {HTMLElement} scroller - infinite-scroller[data-test-id="chat-history-container"]
 */
function performStageSetup(chatHistoryHost) {
    if (
        document.querySelector("#liveView") ||
        document.querySelector("#archiveView")
    ) {
        liveView = document.querySelector("#liveView");
        archiveView = document.querySelector("#archiveView");
        inputArea = document.querySelector(".input-area-container");
        attachSwapListener();
        return;
    }

    const liveParent = chatHistoryHost.parentElement;
    if (!liveParent) return;

    // Create #liveView and move the whole stable chat host into it.
    liveView = document.createElement("div");
    liveView.id = "liveView";

    liveParent.insertBefore(liveView, chatHistoryHost);
    liveView.appendChild(chatHistoryHost);

    // Create #archiveView as sibling.
    archiveView = document.createElement("div");
    archiveView.id = "archiveView";
    archiveView.style.display = "none";

    liveView.insertAdjacentElement("afterend", archiveView);

    // Cache input area for lock/unlock behavior.
    inputArea = document.querySelector(".input-area-container");

    attachSwapListener();

    console.log("Gemini Local History: Renderer initialized.");
}

/**
 * Ensures we only attach one swap listener.
 */
function attachSwapListener() {
    if (window.__geminiLocalHistorySwapBound) return;

    window.addEventListener("gemini-history-swap", async (e) => {
        const { mode, url } = e.detail || {};

        if (!liveView || !archiveView) return;

        if (mode === "ARCHIVE" && url) {
            await switchToArchive(url);
            return;
        }

        if (mode === "LIVE") {
            switchToLive();
        }
    });

    window.__geminiLocalHistorySwapBound = true;
}

/**
 * Switches to the archived view by rebuilding all saved turn containers
 * for the requested chat URL.
 *
 * @param {string} url
 */
async function switchToArchive(url) {
    if (!archiveView || !liveView) return;

    const entries = await getChatEntries(url);

    // Empty archive if nothing found, but still switch views so behavior is explicit.
    archiveView.innerHTML = "";

    // Rebuild with only saved turn containers.
    for (const entry of entries) {
        if (!entry?.innerHtml) continue;
        archiveView.insertAdjacentHTML("beforeend", entry.innerHtml);
    }

    liveView.style.display = "none";
    archiveView.style.display = "block";

    if (inputArea) {
        inputArea.classList.add("input-area-container-locked");
    }

    window.scrollTo(0, document.body.scrollHeight);
}

/**
 * Switches back to the real Gemini live chat.
 */
function switchToLive() {
    if (!archiveView || !liveView) return;

    archiveView.style.display = "none";
    liveView.style.display = "block";
    archiveView.innerHTML = "";

    if (inputArea) {
        inputArea.classList.remove("input-area-container-locked");
    }
}
