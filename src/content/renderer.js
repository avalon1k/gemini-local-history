import { getChatEntries } from "../db.js";

/**
 * Initializes the renderer by waiting for Gemini's stable chat area.
 * We wrap the live chat host and its autosuggest sibling together inside #liveView,
 * then create a sibling #archiveView for read-only local history rendering.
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
        performStageSetup(chatHistoryHost);
    }, 100);
}

/**
 * Creates:
 *
 * <div id="liveView">
 *   <div id="chat-history">...</div>
 *   <div class="autosuggest-scrim"></div>
 * </div>
 *
 * <div id="archiveView" style="display:none"></div>
 *
 * We move both #chat-history and its autosuggest sibling into #liveView.
 */
function performStageSetup(chatHistoryHost) {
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

    liveView.insertAdjacentElement("afterend", archiveView);

    const inputArea = document.querySelector(".input-area-container");

    window.addEventListener("gemini-history-swap", async (e) => {
        const { mode, url } = e.detail;

        if (mode === "ARCHIVE") {
            await switchToArchive(url, liveView, archiveView, inputArea);
        } else {
            switchToLive(liveView, archiveView, inputArea);
        }
    });

    console.log("Gemini Local History: Renderer initialized.");
}

/**
 * Switches to archive mode by rendering saved turn containers into #archiveView.
 */
async function switchToArchive(url, liveView, archiveView, inputArea) {
    const entries = await getChatEntries(url);

    archiveView.innerHTML = entries.map((e) => e.outerHtml).join("");

    liveView.style.display = "none";
    archiveView.style.display = "block";

    if (inputArea) {
        const inputParent = inputArea.closest("input-container");
        if (inputParent) {
            /* it doesn't apply without !important for some reason */
            inputParent.style.setProperty("display", "none", "important");
        }
    }

    window.scrollTo(0, document.body.scrollHeight);
}

/**
 * Switches back to the live Gemini view.
 */
function switchToLive(liveView, archiveView, inputArea) {
    archiveView.style.display = "none";
    liveView.style.display = "contents";
    archiveView.innerHTML = "";

    if (inputArea) {
        const inputParent = inputArea.closest("input-container");
        /* It needs !important for some reason. */
        if (inputParent)
            inputParent.style.setProperty("display", "", "important");
    }
}
