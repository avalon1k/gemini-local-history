/* menuActions.js */
import * as Db from "content/db.js";
import * as Events from "content/core/events.js";
import { State } from "content/core/state.js";

// TODO: still need to hook this up to notebook chats

/**
 * Download a specific chat. (future feature)
 * @param {string} url
 * @returns {void}
 */
export function downloadChat(url) { }

/**
 * Toggles the pinned state of a chat and dispatches the result.
 * @param {string} url
 * @param {HTMLElement} item
 * @returns {Promise<void>}
 */
export async function pinChat(url, item) {
    const pinned = await Db.togglePin(url);

    const eventType = pinned
        ? Events.Type.APP_CHAT_PINNED
        : Events.Type.APP_CHAT_UNPINNED;

    const payload = pinned ? { item } : {};

    const msg = pinned
        ? "Gemini Local History: Chat pinned."
        : "Gemini Local History: Chat unpinned.";

    Events.dispatch(eventType, payload, msg);
    Events.broadcast(Events.Mode.BROADCAST_SYNC_HISTORY);
}

/**
 * Renames a specific chat.
 * @param {string} url
 * @param {string} newTitle
 * @param {HTMLElement} item
 * @returns {Promise<void>}
 */
export async function renameChat(url, newTitle, item) {
    try {
        // NOTE: none of these menuActions functions should ever need to be guarded.
        // But just to be safe, since it interacts with DB.
        const success = await Db.updateTitle(url, newTitle);
        if (!success) throw new Error(`renameChat failed for url: ${url}`);

        Events.dispatch(
            Events.Type.APP_CHAT_RENAMED,
            { item, newTitle },
            "Gemini Local History: Chat renamed.",
        );
        Events.broadcast(Events.Mode.BROADCAST_SYNC_HISTORY);
    } catch (e) {
        console.error("Gemini Local History: ", e);
    }
}

/**
 * Deletes a specific chat from the database and updates the UI.
 * @param {string} url
 * @param {HTMLElement} item
 * @returns {Promise<void>}
 */
export async function deleteChat(url, item) {

    // TODO: we aren't properly handling live chat deletions.
    // Currently, if a live chat is deleted, it works, but subsequent turns in the chat do not save it again.
    // Idk if we should be handling that edge case, or not.
    // Regardless, RESET_TO_LIVE is wrong. It does not bring us back to the initial Greeting page.
    // it just deletes it from our end.
    // 
    // we either need to reset the user to the greeting page, OR save subsequent turns after deleting the active  chat.
    // That will require special handling in turnSignal. 
    try {
        const success = await Db.deleteFullChat(url);
        if (!success) throw new Error(`deleteChat failed for url: ${url}`);

        Events.dispatch(
            Events.Type.APP_CHAT_DELETED,
            { item },
            "Gemini Local History: Chat deleted.",
        );

        if (url === State.Nav.currentViewUrl) {
            Events.dispatch(
                Events.Type.APP_VIEW_SWITCH,
                { mode: Events.Mode.RESET_TO_LIVE, url: "" },
                "Gemini Local History: Active chat deleted. Returning to Live view.",
            );
        }

        Events.broadcast(Events.Mode.BROADCAST_SYNC_HISTORY, {
            deletedUrl: url,
        });
    } catch (e) {
        console.error("Gemini Local History: ", e);
    }
}
