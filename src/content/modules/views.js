/* views.js */
import * as Events from "content/core/customEvents.js";
import * as Selectors from "content/core/selectors.js";
import * as Db from "content/db.js";
import * as Styles from "content/dom/viewStyles.js";
import { State } from "content/core/state.js";

/**
 * @typedef {Object} RendererRefs
 * @property {HTMLElement} liveView
 * @property {HTMLElement} archiveView
 * @property {HTMLElement} archiveScroller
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
    // Defensive
    if (chatHistory.parentElement?.id === "liveView") {
        console.log("Gemini Local History: chatHistory already wrapped.");
        return chatHistory.parentElement;
    }

    // Defensive: Clean up old wrappers if they exist elsewhere
    document.getElementById("liveView")?.remove();
    document.getElementById("archiveView")?.remove();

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

    // Defensive (could be a const)
    State.viewRefs = {
        liveView,
        archiveView,
        archiveScroller,
    };

    if (!State.viewsInitialized) {
        Events.listen(Events.Type.APP_VIEW_SWITCH, (e) => {
            handleViewSwitch(
                /** @type {ViewSwitchEvent} */ (/** @type {any} */ (e).detail),
                State.viewRefs,
            );
        });
        State.viewsInitialized = true;
    }
    console.log("Gemini Local History: initViews() complete.");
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
        Selectors.Gemini.CHAT_STAGE_AUTOSUGGEST_SCRIM,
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
        console.log("ARCHIVE view switch");
        if (!url) {
            console.error(
                "Gemini Local History: Cannot swap to ARCHIVE without a URL.",
            );
            return;
        }
        await switchToArchive(refs, url);
    } else if (
        mode === Events.Mode.LIVE ||
        mode === Events.Mode.RESET_TO_LIVE
    ) {
        console.log("LIVE view switch");
        switchToLive(refs);
    }
    State.currentViewUrl = url;

    // Defensive: unhide the container if it was hidden by sidebar.js to prevent flicker
    Styles.toggleSidenavFlicker(false);
}

/**
 * Switches to archive mode by rendering saved turn containers from DB
 * @param {RendererRefs} refs
 * @param {string} url
 * @returns {Promise<void>}
 */
async function switchToArchive(refs, url) {
    // TODO: we need to make the wrapper guard reset on here so that it works on:
    // away from /app -> click sidebar item
    // Because "away from /app" does not have the wrapper DOM.
    // It's gonna be tricky because #chat-history and some of it's parents don't exist, so we will have to insert them...
    // Ahh man. I'm gonna need to make a HUGE template I think. And copy a TON of vendor styles..

    const { liveView, archiveView, archiveScroller } = refs;

    Styles.toggleLoadingBar(liveView);

    const { turns, styles } = await Db.getArchiveData(url);
    if (!turns.length || !styles.length) {
        console.error(
            "Gemini Local History: Failed to fetch {turns, styles} from DB",
        );
        return;
    }
    // Regex swap: change <p> to <gemini-p>
    // This prevents the browser from ejecting the inner divs.
    let rawHtml = turns.map((turn) => turn.outerHtml).join("");
    rawHtml = rawHtml
        .replace(/<p\b/gi, "<gemini-p")
        .replace(/<\/p>/gi, "</gemini-p>");

    // same thing for cssText
    let cssText = styles.map((style) => style.cssText).join("");
    cssText = cssText.replace(
        /(^|[\s,>+~()])p(?=[\s,>+~().:{]|$)/g,
        "$1gemini-p",
    );

    Styles.injectArchiveStyles(cssText);

    const template = document.createElement("template");
    template.innerHTML = rawHtml;

    // let the DOM calculate everything while hidden
    archiveView.style.display = "block";
    archiveView.style.visibility = "hidden";
    archiveView.style.pointerEvents = "none";

    archiveScroller.scrollTop = 0;
    archiveScroller.replaceChildren(template.content);

    liveView.style.display = "none";
    Styles.toggleInputArea(false);

    // 3 rAFs seems to be the magic number to reduce the jank
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);

    // Display, now that layouts have been calculated
    archiveView.style.visibility = "";
    archiveView.style.pointerEvents = "";

    await new Promise(requestAnimationFrame); // idk why there is a rAF here...

    archiveScroller.scrollTo({
        top: archiveScroller.scrollHeight,
        behavior: "smooth",
    });
}

/**
 * Switches back to the live Gemini view.
 * @param {RendererRefs} refs
 * @returns {void}
 */
function switchToLive(refs) {
    // NOTE: this triggers when going from non-app route -> click liveView item
    // it's safe though.
    const { liveView, archiveView, archiveScroller } = refs;

    Styles.showLiveView(liveView, archiveView);

    archiveScroller.innerHTML = "";
    Styles.removeArchiveStyles();

    Styles.toggleInputArea(true);
}
