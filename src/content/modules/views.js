/* views.js */
import * as Events from "content/core/events.js";
import * as Selectors from "content/core/selectors.js";
import * as Db from "content/db.js";
import * as ViewStyles from "content/dom/viewStyles.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

// TODO @priority(low):
// the native browser scrollbar isn't showing in archive views for some reason.

// TODO @priority(low):
// model-response buttons (like, dislike, etc) are broken in archive views.
// I have no idea how this is possible. My guess is a custom.css regression
//
//  OHhhhh. It's from mobile.
//  when you save a chat on mobile, it has different size action buttons.
//  Not sure if I will fix it or not.

/**
 * @typedef {"" | "LIVE" | "ARCHIVE"} ViewMode
 */

/** @type {ViewMode} */
let view = "";

let refs = null;

/**
 * @typedef {Object} Refs
 * @property {HTMLElement} liveView
 * @property {HTMLElement} archiveView
 * @property {HTMLElement} archiveScroller
 */

/**
 * @typedef {Object} ViewSwitchEvent
 * @property {import("content/core/events.js").CustomEventMode} mode
 * @property {string} url
 */

/**
 * Sets up the event listener for switching between live and archive views.
 * This function is intended to be called once during initialization.
 * @returns {void}
 */
export function setupListeners() {
    Events.listenGroup("GLOBAL", Events.Type.APP_VIEW_SWITCH, (e) => {
        handleViewSwitch(
            /** @type {ViewSwitchEvent} */ (/** @type {any} */ (e).detail),
            refs,
        );
    });

    Logger.Views.LOG_INITIALIZED();
}

/**
 * Wraps existing DOM elements to create the following DOM structure:
 *
 * <div id="liveView">
 *    <div id="chatHistory">
 *        <infinite-scroller>...</infinite-scroller>
 *    </div>
 *    <div id="autosuggestScrim"></div>
 * </div>
 *
 * <div id="archiveView">
 *    <div id="archiveChatHistory">
 *        <infinite-scroller id="archiveScroller">...</infinite-scroller>
 *    </div>
 * </div>
 *
 * @param {HTMLElement} chatHistory
 * @param {HTMLElement} infiniteScroller
 * @returns {HTMLElement | null}
 */
export function createWrapperDom(chatHistory, infiniteScroller) {
    const existing = resolveExistingViews(chatHistory);
    if (existing) return existing;

    const liveView = createLiveView(chatHistory);
    if (!liveView) {
        Logger.Views.ERR_NO_LIVE_VIEW();
        return null;
    }

    const archiveRefs = createArchiveView(chatHistory, infiniteScroller);
    if (!archiveRefs) {
        Logger.Views.ERR_NO_ARCHIVE_VIEW();
        return null;
    }

    const { archiveView, archiveScroller } = archiveRefs;
    liveView.insertAdjacentElement("afterend", archiveView);

    refs = { liveView, archiveView, archiveScroller };

    return liveView;
}

/**
 * HELPER: Handles the already-wrapped and orphaned-view cases before init.
 * Returns the existing liveView if already initialized, null otherwise.
 * @param {HTMLElement} chatHistory
 * @returns {HTMLElement | null}
 */
function resolveExistingViews(chatHistory) {
    if (chatHistory.parentElement?.id === "liveView") {
        Logger.Views.LOG_ALREADY_WRAPPED();
        return chatHistory.parentElement;
    }
    // Cleanup any orphaned view elements from a previous init cycle.
    document.getElementById("liveView")?.remove();
    document.getElementById("archiveView")?.remove();
    return null;
}

/**
 * Wraps chatHistory (and autosuggest scrim if present) in a #liveView div.
 * @param {HTMLElement} chatHistory
 * @returns {HTMLElement | null}
 */
function createLiveView(chatHistory) {
    const parent = chatHistory.parentElement;
    if (!parent) {
        Logger.Views.ERR_NO_PARENT();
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
 * Creates the #archiveView and #archiveScroller wrapper elements.
 * @param {HTMLElement} chatHistory
 * @param {HTMLElement} infiniteScroller
 * @returns {{ archiveView: HTMLElement, archiveScroller: HTMLElement } | null}
 */
function createArchiveView(chatHistory, infiniteScroller) {
    const archiveView = document.createElement("div");
    archiveView.id = "archiveView";
    archiveView.classList.add("glh-element"); // used for cleanup during activity OFF -> ON
    archiveView.style.display = "none";

    const archiveChatHistory = chatHistory.cloneNode(false);
    if (!(archiveChatHistory instanceof HTMLElement)) {
        Logger.Views.ERR_CLONE_FAILED();
        return null;
    }
    archiveChatHistory.id = "archiveChatHistory";

    const archiveScroller = infiniteScroller.cloneNode(false);
    if (!(archiveScroller instanceof HTMLElement)) {
        Logger.Views.ERR_CLONE_FAILED();
        return null;
    }
    archiveScroller.id = "archiveScroller";
    archiveScroller.removeAttribute("data-test-id");

    archiveChatHistory.appendChild(archiveScroller);
    archiveView.appendChild(archiveChatHistory);

    return { archiveView, archiveScroller };
}

/**
 * Handles APP_VIEW_SWITCH events.
 * @param {ViewSwitchEvent} event
 * @param {Refs} refs
 * @returns {Promise<void>}
 */
async function handleViewSwitch(event, refs) {
    const { mode, url } = event;

    if (mode === Events.Mode.ARCHIVE) {
        Logger.Views.LOG_ARCHIVE_SWITCH();
        if (!url) {
            Logger.Views.ERR_NO_URL();
            // NOTE: Release the navigation lock on error path.
            State.Nav.navigatingToChat = false;
            return;
        }
        view = "ARCHIVE";
        await switchToArchive(refs, url);
    } else if (
        mode === Events.Mode.LIVE ||
        mode === Events.Mode.RESET_TO_LIVE
    ) {
        Logger.Views.LOG_LIVE_SWITCH();
        view = "LIVE";
        switchToLive(refs);
    }
    // NOTE: Releases the navigation lock set in router.js::navigateToChat().
    // Must happen here — after the full async render chain completes.
    // See state.js State.Nav.navigatingToChat for full rationale.
    State.Nav.navigatingToChat = false;
    ViewStyles.toggleViewFlicker(false);
}

/**
 * Switches to archive mode by rendering saved turn containers from DB.
 * @param {Refs} refs
 * @param {string} url
 * @returns {Promise<void>}
 */
async function switchToArchive(refs, url) {
    const { liveView, archiveView, archiveScroller } = refs;

    ViewStyles.toggleLoadingBar();

    const knownHashes = State.Scrape.knownHashes;
    // CHORE: we can just pass the knownHashes as a detail in APP_VIEW_SWITCH and drill it down to here
    // Or maybe we just don't optimize this part. Making 80 hashes is like 5ms
    const { turns, styles } = await Db.getArchiveData(url, knownHashes);
    if (!turns.length) {
        // NOTE: we don't guard styles.length because we might already have all of the styles necessary
        Logger.Views.ERR_DB_FETCH_FAILED();
        return;
    }

    // CHORE: should probably make 2 functions for these
    // Regex swap: change <p> to <gemini-p>
    // This prevents the browser from ejecting the inner divs.
    let turnHtml = turns.map((turn) => turn.outerHtml).join("");
    turnHtml = turnHtml
        .replace(/<p\b/gi, "<gemini-p")
        .replace(/<\/p>/gi, "</gemini-p>");

    // same thing for cssText
    let cssText = styles.map((style) => style.cssText).join("");
    const p = /(^|[\s,>+~()])p(?=[\s,>+~().:{]|$)/g;
    cssText = cssText.replace(p, "$1gemini-p");

    // Natively scope the archive styles to #archiveView to isolate it from the rest of the DOM
    const scopedCssText = `@scope (#archiveView) {\n${cssText}\n}`;
    ViewStyles.injectArchiveStyles(scopedCssText);

    await ViewStyles.showArchiveView(
        liveView,
        archiveView,
        archiveScroller,
        turnHtml,
    );
}

/**
 * Switches back to the live Gemini view.
 * NOTE: Safe to call when going from non-app route -> click liveView item.
 * @param {Refs} refs
 * @returns {void}
 */
function switchToLive(refs) {
    const { liveView, archiveView, archiveScroller } = refs;

    ViewStyles.showLiveView(liveView, archiveView);
    archiveScroller.innerHTML = "";
    ViewStyles.removeArchiveStyles();
    ViewStyles.toggleInputArea(true);
}

/**
 * Determines if we're currently viewing an archive.
 *
 * Works on all cases:
 * - Fresh gemini
 * - non-app routes
 * - app routes.
 * @returns {boolean}
 */
export function onArchive() {
    const currentView = State.Nav.currentViewUrl || window.location.href;
    const onApp = currentView.includes("/app");

    if (!onApp) return false;
    return view === "ARCHIVE";
}
