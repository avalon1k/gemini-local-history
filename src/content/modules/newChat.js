/* modules/newChat.js */
import * as Events from "content/core/customEvents.js";
import { State } from "content/core/state.js";

/**
 * Handles logic for the "New Chat" confirmation dialog.
 * Ensures the extension switches back to the Live view when a new chat is started.
 * @returns {void}
 */
export function initNewChat() {
    if (State.NewChat.initialized) return;
    State.NewChat.initialized = true;
    console.log("Gemini Local History: initNewChat() initialized");

    Events.listen(Events.Type.DOM_NEW_CHAT_DIALOG_FOUND, (event) => {
        if (!(event instanceof CustomEvent)) return;
        const confirmBtn = event.detail;
        if (!(confirmBtn instanceof HTMLElement)) return;

        confirmBtn.addEventListener("click", () => {
            // Reset navigation state
            const url = window.location.href;
            State.Nav.liveViewUrl = "";
            State.Nav.currentViewUrl = url;

            console.log(
                "Gemini Local History: confirmBtn on click, url: ",
                url,
            );

            // Clear sidebar selection
            Events.dispatch(Events.Type.APP_NAVIGATE_AWAY_FROM_APP, {});

            Events.dispatch(Events.Type.APP_VIEW_SWITCH, {
                mode: Events.Mode.RESET_TO_LIVE,
                url,
            });
        });
        console.log("Gemini Local History: Attached confirmBtn listener");
    });
}
