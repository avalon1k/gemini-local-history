/* detector.js */
import * as RelativeFind from "content/dom/relativeFinder.js";
import * as Events from "content/core/customEvents.js";
import * as Selectors from "content/core/selectors.js";
import * as Utils from "content/core/utils.js";
import { State } from "content/core/state.js";

/**
 * Detects <model-response> completion via the "thumb-up-button" as a signal.
 * Uses a WeakSet (processedTurns) to avoid dupe entries in the DB
 * @param {HTMLElement} liveView
 * @returns {void}
 */
export function responseCompletion(liveView) {
    const turns = liveView.querySelectorAll(
        Selectors.Gemini.CHAT_STAGE_TURN_CONTAINER,
    );
    const turnContainer = turns[turns.length - 1];

    if (!(turnContainer instanceof HTMLElement)) return;

    // TODO: this is somehow failing on inline code again.
    // I have NO idea how. I changed nothing. Must be a google update.

    // NOTE: bardAvatar unfortunately misses some sheets.
    // So we have to do the BS 1s timeout/snapshot below
    const bardAvatar = RelativeFind.bardAvatarCompletion(turnContainer);
    if (!bardAvatar) return;

    if (State.processedTurns.has(turnContainer)) return;
    State.processedTurns.add(turnContainer);

    console.log(
        "Gemini Local History: bardAvatar completion & passed processedTurns",
        "turnContainer: ",
        turnContainer,
    );
    // 📸 THE SNAPSHOT (0ms)
    // We capture these immediately because the user might navigate away
    // during the 1s wait-for-styles-hydration delay.
    const urlAtCompletion = window.location.href;
    const turnSnapshot = turnContainer.cloneNode(true);

    const msg = "Gemini Local History: DOM_TURN_COMPLETED Event Dispatched";

    // NOTE: this is a poor man's solution. But it is very reliable in testing.
    // What I need is a perfect signal. I don't think it exists though.
    setTimeout(
        () =>
            Events.dispatch(
                Events.Type.DOM_TURN_COMPLETED,
                // NOTE: this is working perfectly. I believe the snapshot is the issue.
                {
                    turnSnapshot,
                    urlAtCompletion,
                },
                msg,
            ),

        1000,
    );
}

/**
 * @param {HTMLElement} infiniteScroller
 * @returns {void}
 */
export function sidebarToggle(infiniteScroller) {
    // Defensive: this is really not necessary because of the animation time -> impossible to trigger that fast
    const isOpen = RelativeFind.isSidebarOpen(infiniteScroller);

    if (State.sidebarOpen === isOpen) return;
    State.sidebarOpen = isOpen;

    let event;
    let msg = "Gemini Local History: ";

    if (!isOpen) {
        event = Events.Type.DOM_SIDEBAR_CLOSED;
        msg += "DOM_SIDEBAR_CLOSED Event Dispatched";
    } else {
        event = Events.Type.DOM_SIDEBAR_OPENED;
        msg += "DOM_SIDEBAR_OPENED Event Dispatched";
    }
    Events.dispatch(event, { infiniteScroller: infiniteScroller }, msg);
}

/**
 * @param {HTMLElement} overlayContainer
 * @returns {void}
 */
export function newChatDialogFound(overlayContainer) {
    const confirmButton = RelativeFind.confirmButton(overlayContainer);
    if (!confirmButton) return;

    if (State.processedConfirmButtons.has(confirmButton)) return;
    State.processedConfirmButtons.add(confirmButton);

    const msg = "Gemini Local History: NEW_CHAT_DIALOG_EVENT_FOUND Dispatched";

    Events.dispatch(Events.Type.DOM_NEW_CHAT_DIALOG_FOUND, confirmButton, msg);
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
    if (State.activityStatusLock) return;

    // Guard: only react to the nag box itself, not the shim or other children
    if (!node.matches?.(Selectors.Gemini.SIDEBAR_NAG_BOX)) return;

    State.activityStatusLock = true;

    // Removed → activity ON (true); Added → activity OFF (false)
    const currentStatus = !node.isConnected;

    // Purge stale hidden nagBoxes only on the onAdded path (fresh nagBox inserted)
    if (node.isConnected) {
        Utils.removeElementsByClass("glh-hidden-nag-box");
    }

    const storage = await browser.storage.local.get("ACTIVITY_STATUS");
    const lastKnownStatus = storage.ACTIVITY_STATUS;

    if (lastKnownStatus === currentStatus) return;

    await browser.storage.local.set({ ACTIVITY_STATUS: currentStatus });

    State.activityStatusLock = false;
}
