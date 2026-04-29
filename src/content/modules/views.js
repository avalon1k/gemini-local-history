/* views.js */
import * as Events from "content/core/customEvents.js";
import * as Selectors from "content/core/selectors.js";
import * as Db from "content/db.js";
import * as Styles from "content/modules/extractStyles.js";

/**
 * @typedef {Object} RendererRefs
 * @property {HTMLElement} liveView
 * @property {HTMLElement} archiveView
 * @property {HTMLElement} archiveScroller
 * @property {HTMLElement | null} inputArea
 */

/**
 * @typedef {Object} ViewSwitchEvent
 * @property {import("content/core/customEvents.js").CustomEventMode} mode
 * @property {string} url
 */

/**
 * Sets up initial #liveView and #archiveView DOM structure
 * @param {HTMLElement} chatHistory
 * @param {HTMLElement} infiniteScroller
 * @returns {HTMLElement | null}
 */
export function initViews(chatHistory, infiniteScroller) {
    const liveView = createLiveView(chatHistory);
    if (!liveView) {
        console.error(
            "Gemini Local History: Failed to create liveView wrapper.",
        );
        return null;
    }

    const archiveRefs = createArchiveView(chatHistory, infiniteScroller);
    if (!archiveRefs) {
        console.error(
            "Gemini Local History: Failed to create archiveView wrapper.",
        );
        return null;
    }

    const { archiveView, archiveScroller } = archiveRefs;
    liveView.insertAdjacentElement("afterend", archiveView);

    /** @type {HTMLElement | null} */
    const inputArea = document.querySelector(".input-area-container");
    if (!inputArea) {
        console.warn(
            "Gemini Local History: .input-area-container not found. Input hiding will be disabled.",
        );
    }

    const refs = {
        liveView,
        archiveView,
        archiveScroller,
        inputArea,
    };

    Events.listen(Events.Type.APP_VIEW_SWITCH, (e) => {
        handleViewSwitch(
            /** @type {ViewSwitchEvent} */ (/** @type {any} */ (e).detail),
            refs,
        );
    });
    console.log("Gemini Local History: initChatStage() complete.");
    return liveView;
}

/**
 * Helper: for initChatStage
 * @param {HTMLElement} chatHistory
 * @returns {HTMLElement | null}
 */
function createLiveView(chatHistory) {
    const parent = chatHistory.parentElement;
    if (!parent) {
        console.error(
            "Gemini Local History: chatHistory has no parent element.",
        );
        return null;
    }

    const autosuggestScrim = parent.querySelector(
        Selectors.Gemini.AUTOSUGGEST_SCRIM,
    );

    const liveView = document.createElement("div");
    liveView.id = "liveView";

    parent.insertBefore(liveView, chatHistory);
    liveView.appendChild(chatHistory);

    if (autosuggestScrim instanceof HTMLElement) {
        liveView.appendChild(autosuggestScrim);
    }

    return liveView;
}

/**
 * Helper: for initChatStage
 * @param {HTMLElement} chatHistory
 * @param {HTMLElement} infiniteScroller
 * @returns {{archiveView: HTMLElement, archiveScroller: HTMLElement} | null}
 */
function createArchiveView(chatHistory, infiniteScroller) {
    const archiveView = document.createElement("div");
    archiveView.id = "archiveView";
    archiveView.style.display = "none";

    const archiveChatHistory = chatHistory.cloneNode(false);
    if (!(archiveChatHistory instanceof HTMLElement)) {
        console.error(
            "Gemini Local History: Failed to clone chatHistory for archive.",
        );
        return null;
    }
    archiveChatHistory.id = "archiveChatHistory";

    const archiveScroller = infiniteScroller.cloneNode(false);
    if (!(archiveScroller instanceof HTMLElement)) {
        console.error(
            "Gemini Local History: Failed to clone infiniteScroller for archive.",
        );
        return null;
    }
    archiveScroller.id = "archiveScroller";
    archiveScroller.removeAttribute("data-test-id");

    archiveChatHistory.appendChild(archiveScroller);
    archiveView.appendChild(archiveChatHistory);

    return { archiveView, archiveScroller };
}

/**
 * handles "glh-view-switch" events
 * @param {ViewSwitchEvent} event
 * @param {RendererRefs} refs
 * @returns {Promise<void>}
 */
async function handleViewSwitch(event, refs) {
    const { mode, url } = event;

    if (mode === Events.Mode.ARCHIVE) {
        if (!url) {
            console.error(
                "Gemini Local History: Cannot swap to ARCHIVE without a URL.",
            );
            return;
        }
        await switchToArchive(refs, url);
        return;
    }

    if (mode === Events.Mode.LIVE || mode === Events.Mode.RESET_TO_LIVE) {
        switchToLive(refs);
    }
}

/**
 * Switches to archive mode by rendering saved turn containers.
 * @param {RendererRefs} refs
 * @param {string} url
 * @returns {Promise<void>}
 */
async function switchToArchive(refs, url) {
    const { liveView, archiveView, archiveScroller, inputArea } = refs;

    const [entries, styleBundle] = await Promise.all([
        Db.getChatEntries(url),
        Db.getStyleBundle(url),
    ]);

    Styles.injectArchiveStyles(styleBundle?.cssText || "");

    archiveScroller.innerHTML = entries.map((e) => e.outerHtml).join("");

    Styles.showArchiveView(liveView, archiveView);

    if (inputArea) {
        Styles.toggleInputArea(inputArea, false);
    }

    window.scrollTo(0, document.body.scrollHeight);
}

/**
 * Switches back to the live Gemini view.
 * @param {RendererRefs} refs
 * @returns {void}
 */
function switchToLive(refs) {
    const { liveView, archiveView, archiveScroller, inputArea } = refs;

    Styles.showLiveView(liveView, archiveView);

    archiveScroller.innerHTML = "";
    Styles.removeArchiveStyles();

    if (inputArea) {
        Styles.toggleInputArea(inputArea, true);
    }
}
