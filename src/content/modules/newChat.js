/* modules/newChat.js */
import * as Events from "content/core/events.js";
import { State } from "content/core/state.js";

/**
 * Handles logic for the "New Chat" confirmation dialog.
 * Ensures the extension switches back to the Live view when a new chat is started.
 * @returns {void}
 */
export function initNewChat() {
    Events.listenGroup(
        "GLOBAL",
        Events.Type.DOM_NEW_CHAT_DIALOG_FOUND,
        (/** @type {CustomEvent} */ { detail }) => {
            const { confirmBtn } = detail;

            confirmBtn.addEventListener("click", () => {
                const url = window.location.href;

                // Reset navigation state
                State.Nav.liveViewUrl = "";
                State.Nav.currentViewUrl = url;

                // Clear sidebar selection
                // TODO: these two events are confusing.
                // We should probably just make a "APP_NEW_CHAT" event and have the listeners handle it.
                // We aren't leaving /app, so the first event is also semantically wrong.
                Events.dispatch(Events.Type.APP_ROUTE_EXIT, {});
                Events.dispatch(Events.Type.APP_VIEW_SWITCH, {
                    mode: Events.Mode.RESET_TO_LIVE,
                    url,
                });
            });
        },
    );
}
