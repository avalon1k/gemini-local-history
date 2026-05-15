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
            // TODO: Might be able to completely replace newChat.js, given the new background.js architecture

            confirmBtn.addEventListener("click", () => {
                Events.dispatch(
                    Events.Type.APP_VIEW_SWITCH,
                    {
                        mode: Events.Mode.RESET_TO_LIVE,
                        url: window.location.href, // safe, click guarantees reset to /app
                    },
                    "Gemini Local History: New Chat confirmed. Resetting to Live view.",
                );
                State.liveViewUrl = "";
                State.processedSheets = new Set();
                State.processedConfirmButtons = new Set();
                State.processedTurns = new Set();

                // used to clear sidebar selection.
                State.currentViewUrl = window.location.href; // safe, click guarantees reset to /app
                Events.dispatch(Events.Type.APP_NAVIGATE_AWAY_FROM_APP, {});
            });
        });

        State.newChatInitialized = true;
    }

    console.log("Gemini Local History: initNewChat() initialized.");
}
