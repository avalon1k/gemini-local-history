/* detector.js */
import * as RelativeFind from "content/dom/relativeFinder.js";
import * as Events from "content/core/customEvents.js";
import * as Selectors from "content/core/selectors.js";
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

    // NOTE: bardAvatar is unfortunately missing some sheets.
    // It's missing the inline code sheet.
    const bardAvatar = RelativeFind.bardAvatarCompletion(turnContainer);
    if (!bardAvatar) return;

    if (State.processedTurns.has(turnContainer)) return;
    State.processedTurns.add(turnContainer);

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
    let event;
    let msg = "Gemini Local History: ";

    if (!RelativeFind.isSidebarOpen(infiniteScroller)) {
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
