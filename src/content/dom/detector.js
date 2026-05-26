/* detector.js */
import * as RelativeFind from "content/dom/relativeFinder.js";
import * as Events from "content/core/events.js";
import * as Selectors from "content/core/selectors.js";
import * as Utils from "content/core/utils.js";
import { State } from "content/core/state.js";

/** @type {boolean} */
let activityStatusLock = false;

/**
 * Tracks confirm buttons that have already been processed to avoid
 * attaching duplicate listeners.
 * @type {WeakSet<HTMLElement>}
 */
let processedConfirmButtons = new WeakSet();

/**
 * Detects sidebar open/close via class changes on the infiniteScroller.
 * @param {HTMLElement} infiniteScroller
 * @returns {void}
 */
export function sidebarMutation(infiniteScroller) {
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
export async function nagBoxMutation(node) {
    if (activityStatusLock) return;

    // TODO: this is not coming back on from activity OFF -> ON -> OFF
    // nagBox is still showing at that point. Logs do not detect status change.

    // Guard: only react to the nag box itself, not the shim or other children
    if (!node.matches?.(Selectors.Gemini.SIDEBAR_NAG_BOX)) return;

    activityStatusLock = true;

    // Removed → activity ON (true); Added → activity OFF (false)
    const currentStatus = !node.isConnected;

    // Purge stale hidden nagBoxes only on the onAdded path (fresh nagBox inserted)
    if (node.isConnected) {
        Utils.removeElementsByClass("glh-hidden-nag-box");
    }

    const storage = await browser.storage.local.get("ACTIVITY_STATUS");
    const lastKnownStatus = storage.ACTIVITY_STATUS;

    if (lastKnownStatus === currentStatus) {
        activityStatusLock = false;
        return;
    }

    await browser.storage.local.set({ ACTIVITY_STATUS: currentStatus });

    activityStatusLock = false;
}

/**
 * Detects if the new chat dialog has been opened within the overlay container,
 * and dispatches a DOM_NEW_CHAT_DIALOG_FOUND event with the confirm button if so.
 * @param {HTMLElement} overlayContainer - The Angular CDK overlay container.
 * @returns {void}
 */
export function overlayMutation(overlayContainer) {
    const confirmBtn = RelativeFind.confirmButton(overlayContainer);
    if (!confirmBtn) return;

    if (processedConfirmButtons.has(confirmBtn)) return;
    processedConfirmButtons.add(confirmBtn);

    const msg = "Gemini Local History: NEW_CHAT_DIALOG_EVENT_FOUND Dispatched";
    Events.dispatch(Events.Type.DOM_NEW_CHAT_DIALOG_FOUND, { confirmBtn }, msg);
}

/**
 * Handle DOM mutations inside the live chat view.
 * @param {HTMLElement} el - Mutated element.
 * @param {HTMLElement} liveView - The overall live view element.
 * @returns {void}
 */
export function turnMutation(el, liveView) {
    const newestTurn = RelativeFind.newestTurnContainer(liveView);
    if (!newestTurn) return;

    // Only respond to mutations within the newest turn
    const isNewest =
        el.closest(Selectors.Gemini.CHAT_STAGE_TURN_CONTAINER) === newestTurn;
    if (!isNewest) return;

    // Guard: Only start/restart the timer if the newest turn is fully initialized with both query and response (ignores Greeting/"New Chat")
    const components = RelativeFind.turnComponents(newestTurn);
    if (!components.userQuery || !components.modelResponse) return;

    // TODO: this might need to be optimized. 100s of events can fire per second.
    Events.dispatch(Events.Type.DOM_TURN_MUTATION, { newestTurn });
}
