/* newChat.js */
import * as Events from "content/core/customEvents.js";
import { State } from "content/core/state.js";

/**
 * Handles logic for the "New Chat" confirmation dialog.
 * Ensures the extension switches back to the Live view when a new chat is started.
 * @returns {void}
 */
export function initNewChat() {
    if (!State.newChatInitialized) {
        Events.listen(Events.Type.DOM_NEW_CHAT_DIALOG_FOUND, (event) => {
            if (!(event instanceof CustomEvent)) return;
            const confirmBtn = event.detail;
            if (!(confirmBtn instanceof HTMLElement)) return;
            /* TODO:
             * "Gems" and "My Stuff" also need to be reset, just like this.
             */

            // TODO: Might be able to completely replace newChat.js, given the new background.js architecture

            // TODO: The temporary chat btn in the top left (18+ feature) should also be able to reset to LIVE view via a APP_CLEAR_SIDEBAR_SELECTION event.

            confirmBtn.addEventListener("click", () => {
                Events.dispatch(
                    Events.Type.APP_VIEW_SWITCH,
                    {
                        mode: Events.Mode.RESET_TO_LIVE,
                        url: window.location.href,
                    },
                    "Gemini Local History: New Chat confirmed. Resetting to Live view.",
                );
                State.liveViewUrl = "";
                State.processedSheets = new Set();
                State.processedConfirmButtons = new Set();
                State.processedTurns = new Set();

                // used to clear sidebar selection.
                State.currentViewUrl = window.location.href;
                Events.dispatch(Events.Type.APP_NAVIGATE_AWAY_FROM_APP, {});
            });
        });

        State.newChatInitialized = true;
    }

    console.log("Gemini Local History: initNewChat() initialized.");
}
