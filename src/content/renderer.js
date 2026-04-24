import { getChatEntries, getStyleBundle } from "../db.js";

/**
 * Initializes the renderer by waiting for Gemini's stable chat area.
 */
export function initRenderer() {
    const setupInterval = setInterval(() => {
        if (document.querySelector("#liveView")) {
            clearInterval(setupInterval);
            return;
        }

        const chatHistoryHost = document.querySelector("#chat-history");
        if (!chatHistoryHost) return;

        const scroller = chatHistoryHost.querySelector(
            'infinite-scroller[data-test-id="chat-history-container"]',
        );
        if (!scroller) return;

        clearInterval(setupInterval);
        performStageSetup(chatHistoryHost, scroller);
    }, 100);
}

/**
 * @typedef {Object} HistorySwapDetail
 * @property {"LIVE"|"ARCHIVE"|"RESET_TO_LIVE"} mode
 * @property {string} url
 */

/**
 *  Creates:
 *
 * <div id="liveView">
 *   <div id="chat-history">
 *     <infinite-scroller data-test-id="chat-history-container">...</infinite-scroller>
 *  <div class="autosuggest-scrim"></div>
 *   </div>
 * </div>
 *
 * <div id="archiveView" style="display:none">
 *   <div id="archiveChatHistory"> // cloned from #chat-history
 *     <infinite-scroller id="archiveScroller">...</infinite-scroller> // cloned from <infinite-scroller>
 *   </div>
 * </div>
 *
 * @param {Element} chatHistoryHost
 * @param {Element} liveScroller
 */
function performStageSetup(chatHistoryHost, liveScroller) {
    const parent = chatHistoryHost.parentElement;
    if (!parent) return;

    const autosuggestScrim = parent.querySelector(".autosuggest-scrim");

    const liveView = document.createElement("div");
    liveView.id = "liveView";

    parent.insertBefore(liveView, chatHistoryHost);
    liveView.appendChild(chatHistoryHost);

    if (autosuggestScrim) {
        liveView.appendChild(autosuggestScrim);
    }

    const archiveView = document.createElement("div");
    archiveView.id = "archiveView";
    archiveView.style.display = "none";

    const archiveChatHistory = chatHistoryHost.cloneNode(false);
    if (!(archiveChatHistory instanceof HTMLElement)) return;
    archiveChatHistory.id = "archiveChatHistory";

    const archiveScroller = liveScroller.cloneNode(false);
    if (!(archiveScroller instanceof HTMLElement)) return;
    archiveScroller.id = "archiveScroller";
    archiveScroller.removeAttribute("data-test-id");

    archiveChatHistory.appendChild(archiveScroller);
    archiveView.appendChild(archiveChatHistory);

    liveView.insertAdjacentElement("afterend", archiveView);

    const inputArea = document.querySelector(".input-area-container");

    window.addEventListener("gemini-history-swap", async (e) => {
        const event = /** @type {CustomEvent<HistorySwapDetail>} */ (e);
        const { mode, url } = event.detail;

        if (mode === "ARCHIVE") {
            await switchToArchive(
                url,
                liveView,
                archiveView,
                archiveScroller,
                inputArea,
            );
        } else if (mode === "RESET_TO_LIVE") {
            switchToLive(liveView, archiveView, archiveScroller, inputArea);
        } else {
            switchToLive(liveView, archiveView, archiveScroller, inputArea);
        }
    });

    console.log("Gemini Local History: Renderer initialized.");
}

/**
 * Switches to archive mode by rendering saved turn containers.
 * @param {string} url
 * @param {HTMLElement} liveView
 * @param {HTMLElement} archiveView
 * @param {HTMLElement} archiveScroller
 * @param {Element|null} inputArea
 */
async function switchToArchive(
    url,
    liveView,
    archiveView,
    archiveScroller,
    inputArea,
) {
    const [entries, styleBundle] = await Promise.all([
        getChatEntries(url),
        getStyleBundle(url),
    ]);

    injectArchiveStyles(styleBundle?.cssText || "");

    archiveScroller.innerHTML = entries.map((e) => e.outerHtml).join("");

    liveView.style.display = "none";
    archiveView.style.display = "block";

    if (inputArea) {
        const inputParent = inputArea.closest("input-container");
        if (inputParent instanceof HTMLElement) {
            inputParent.style.setProperty("display", "none", "important");
        }
    }

    window.scrollTo(0, document.body.scrollHeight);
}

/**
 * Switches back to the live Gemini view.
 * @param {HTMLElement} liveView
 * @param {HTMLElement} archiveView
 * @param {HTMLElement} archiveScroller
 * @param {Element|null} inputArea
 */
function switchToLive(liveView, archiveView, archiveScroller, inputArea) {
    archiveView.style.display = "none";
    liveView.style.display = "contents";
    archiveScroller.innerHTML = "";
    removeArchiveStyles();

    if (inputArea) {
        const inputParent = inputArea.closest("input-container");
        if (inputParent instanceof HTMLElement) {
            inputParent.style.setProperty("display", "", "important");
        }
    }
}

/**
 * @param {string} cssText
 */
function injectArchiveStyles(cssText) {
    let style = document.querySelector("#archiveStyle");

    if (!style) {
        style = document.createElement("style");
        style.id = "archiveStyle";
        document.head.appendChild(style);
    }

    style.textContent = cssText;
}

function removeArchiveStyles() {
    const style = document.querySelector("#archiveStyle");
    if (style) style.textContent = "";
}
