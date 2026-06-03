/* menuActions.js */
import * as Db from "content/db.js";
import * as Events from "content/core/events.js";
import * as Views from "content/modules/views.js";
import * as RelativeFind from "content/dom/relativeFinder.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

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
    const isNotebook = RelativeFind.isNotebookItem(item);
    // NOTE: I can't guard this with try/catch because we expect a bool already from togglePin
    // TODO: we should refactor the db fns to take a `currPinnedState` arg, and set the pinned state inside of sidebar.js in the items.
    const newPinnedState = isNotebook
        ? await Db.toggleNotebookPin(url)
        : await Db.togglePin(url);

    const eventType = newPinnedState
        ? Events.Type.APP_CHAT_PINNED
        : Events.Type.APP_CHAT_UNPINNED;

    const payload = newPinnedState ? { item } : {};

    Logger.MenuActions.LOG_CHAT_PINNED(newPinnedState);
    Events.dispatch(eventType, payload);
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
        const isNotebook = RelativeFind.isNotebookItem(item);
        const success = isNotebook
            ? await Db.updateNotebookChatTitle(url, newTitle)
            : await Db.updateTitle(url, newTitle);
        if (!success) throw new Error();

        Logger.MenuActions.LOG_CHAT_RENAMED(newTitle);
        Events.dispatch(Events.Type.APP_CHAT_RENAMED, { item, newTitle });
        Events.broadcast(Events.Mode.BROADCAST_SYNC_HISTORY);
    } catch {
        Logger.MenuActions.WARN_CHAT_RENAMED(url);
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
        const isNotebook = RelativeFind.isNotebookItem(item);
        const success = isNotebook
            ? await Db.deleteFullNotebookChat(url)
            : await Db.deleteFullChat(url);
        if (!success) throw new Error();

        handleChatDeletion(url);

        Logger.MenuActions.LOG_CHAT_DELETED();
        Events.dispatch(Events.Type.APP_CHAT_DELETED, { item });

        Events.broadcast(Events.Mode.BROADCAST_SYNC_HISTORY, {
            deletedUrl: url,
        });
    } catch {
        Logger.MenuActions.WARN_CHAT_DELETED(url);
    }
}

/**
 * Clears navigation state caches when a chat is deleted.
 * @param {string} url
 * @returns {void}
 */
export function handleChatDeletion(url) {
    const onArchive = Views.onArchive();

    // Allow for a new APP_URL_UPDATE upon case: live chat deletion -> continue chat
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
