/* detector.js */
import * as RelativeFind from "content/dom/relativeFinder.js";
import * as Events from "content/core/customEvents.js";

// Track processed turn containers so the same completed turn is not saved twice.
let processedTurns = new WeakSet(); // needs to reset on NewChat
let processedConfirmButtons = new WeakSet(); // guards dupes on New Chat onAdded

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

    if (processedTurns.has(turnContainer)) return;
    processedTurns.add(turnContainer);

    const msg = "Gemini Local History: DOM_TURN_COMPLETED Event Dispatched";

    Events.dispatch(
        Events.Type.DOM_TURN_COMPLETED,
        /** @type {import("content/modules/scrapeTurn.js").TurnCompletedEvent} */
        { turnContainer, url: window.location.href }, // pass turnContainer for scrapeAndSave()
        msg,
    );

    /* TODO: this should not be here.
     * I should make a dedicated module for Weak Sets, and import it here instead. */
    Events.listen(Events.Type.NEW_CHAT_RESET_STATE, () => {
        processedTurns = new WeakSet(); // not strictly required, but good practice.
    });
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

    if (processedConfirmButtons.has(confirmButton)) return;
    processedConfirmButtons.add(confirmButton);

    const msg = "Gemini Local History: NEW_CHAT_DIALOG_EVENT_FOUND Dispatched";

    Events.dispatch(Events.Type.DOM_NEW_CHAT_DIALOG_FOUND, confirmButton, msg);
}
