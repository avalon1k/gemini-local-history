/* detector.js */
import * as RelativeFind from "content/dom/relativeFinder.js";
import * as Events from "content/core/customEvents.js";
import * as Selectors from "content/core/selectors.js";
import * as Utils from "content/core/utils.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

/**
 * Detects sidebar open/close via class changes on the infiniteScroller.
 * @param {HTMLElement} infiniteScroller
 * @returns {void}
 */
export function sidebarToggle(infiniteScroller) {
    // Ignore mutations until we check initial value in sidebar.js::initSidebar()
    if (State.Sidebar.isOpen === null) return;

    const isOpen = RelativeFind.isSidebarOpen(infiniteScroller);

    // if what we see is what we already have -> return
    if (State.Sidebar.isOpen === isOpen) return;
    State.Sidebar.isOpen = isOpen;

    const event = isOpen
        ? Events.Type.DOM_SIDEBAR_OPENED
        : Events.Type.DOM_SIDEBAR_CLOSED;

    const msg = `Gemini Local History: ${event} Event Dispatched`;
    Events.dispatch(event, { infiniteScroller }, msg);
}

/**
 * Detects activity status changes via nagBox insertion/removal in .chat-history.
 * Called for both onAdded and onRemoved by the activity observer.
 *
 * NOTE: node.isConnected is reliable here because MutationObserver callbacks fire
 * *after* the mutation is applied. A removed node is already detached (false),
 * an added node is already attached (true).
 *
 * @param {HTMLElement} node
 * @returns {Promise<void>}
 */
export async function activityStatus(node) {
    if (State.Scrape.activityStatusLock) return;

    // Guard: only react to the nag box itself, not the shim or other children
    if (!node.matches?.(Selectors.Gemini.SIDEBAR_NAG_BOX)) return;

    State.Scrape.activityStatusLock = true;

    // Removed → activity ON (true); Added → activity OFF (false)
    const currentStatus = !node.isConnected;

    // Purge stale hidden nagBoxes only on the onAdded path (fresh nagBox inserted)
    if (node.isConnected) {
        Utils.removeElementsByClass("glh-hidden-nag-box");
    }

    const storage = await browser.storage.local.get("ACTIVITY_STATUS");
    const lastKnownStatus = storage.ACTIVITY_STATUS;

    if (lastKnownStatus === currentStatus) {
        State.Scrape.activityStatusLock = false;
        return;
    }

    await browser.storage.local.set({ ACTIVITY_STATUS: currentStatus });

    State.Scrape.activityStatusLock = false;
}

/**
 * Detects if the new chat dialog has been opened within the overlay container,
 * and dispatches a DOM_NEW_CHAT_DIALOG_FOUND event with the confirm button if so.
 * @param {HTMLElement} overlayContainer - The Angular CDK overlay container.
 * @returns {void}
 */
export function newChatDialogFound(overlayContainer) {
    const confirmBtn = RelativeFind.confirmButton(overlayContainer);
    if (!confirmBtn) return;

    if (State.NewChat.processedConfirmButtons.has(confirmBtn)) return;
    State.NewChat.processedConfirmButtons.add(confirmBtn);

    const msg = "Gemini Local History: NEW_CHAT_DIALOG_EVENT_FOUND Dispatched";
    Events.dispatch(Events.Type.DOM_NEW_CHAT_DIALOG_FOUND, confirmBtn, msg);
}
