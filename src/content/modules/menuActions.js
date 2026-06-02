/* menuActions.js */
import * as Db from "content/db.js";
import * as Events from "content/core/events.js";
import * as Views from "content/modules/views.js";
import { State } from "content/core/state.js";

// TODO: still need to hook this up to notebook chats

/**
 * Download a specific chat. (future feature)
 * @param {string} url
 * @returns {void}
 */
export function downloadChat(url) {
    console.warn("downloadChat not implemented", url);
}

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
    try {
        const success = State.Notebooks.isActive
            ? await Db.deleteFullNotebookChat(url)
            : await Db.deleteFullChat(url);
        if (!success) throw new Error(`deleteChat failed for url: ${url}`);

        handleChatDeletion(url);

        Events.dispatch(
            Events.Type.APP_CHAT_DELETED,
            { item },
            "Gemini Local History: Chat deleted.",
        );

        Events.broadcast(Events.Mode.BROADCAST_SYNC_HISTORY, {
            deletedUrl: url,
        });
    } catch (e) {
        console.error("Gemini Local History: ", e);
    }
}

/**
 * Clears navigation state caches when a chat is deleted.
 * @param {string} url
 * @returns {void}
 */
export function handleChatDeletion(url) {
    const onArchive = Views.onArchive();

    // Allow for a new APP_URL_UPDATE upon live chat deletion -> continue chat
    State.Nav.uniqueUrls.delete(url);

    if (State.Nav.liveViewUrl === url) {
        State.Nav.liveViewUrl = "";

        // Reset this so we scrape all sheets again if the chat is continued.
        State.Scrape.processedSheets.clear();
    }

    // If we just deleted the archive we are looking at, view swap back to live view.
    if (onArchive && url === State.Nav.currentViewUrl) {
        Events.dispatch(Events.Type.APP_VIEW_SWITCH, {
            mode: Events.Mode.RESET_TO_LIVE,
        });
    }
}
