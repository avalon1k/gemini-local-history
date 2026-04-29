/* detector.js */
import * as RelativeFind from "content/dom/relativeFinder.js";
import * as Events from "content/core/customEvents.js";
import { State } from "content/core/state";

/**
 * Detecs <model-response> completion via the "thumb-up-button" as a signal.
 * Uses a WeakSet (processedTurns) to avoid dupe entries in the DB
 * @param {HTMLElement} element
 * @returns {void}
 */
export function responseCompletion(element) {
    const thumbUpButton = RelativeFind.thumbUpButton(element);
    if (!thumbUpButton) return;

    const turnContainer = RelativeFind.turnContainer(thumbUpButton);
    if (!turnContainer) return;

    if (State.processedTurns.has(turnContainer)) return;
    State.processedTurns.add(turnContainer);

    const msg = "Gemini Local History: DOM_TURN_COMPLETED Event Dispatched";

    Events.dispatch(
        Events.Type.DOM_TURN_COMPLETED,
        /** @type {import("content/modules/scrapeTurn.js").TurnCompletedEvent} */
        { turnContainer, url: window.location.href }, // pass turnContainer for scrapeAndSave()
        msg,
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
