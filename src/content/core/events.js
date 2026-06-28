/* core/events.js */
import { State } from "content/core/state.js";

/**
 * @typedef {keyof typeof Type} CustomEventName
 */

/**
 * @typedef {keyof typeof Mode} CustomEventMode
 */

/**
 * Enum for custom event names.
 * @readonly
 * @enum {CustomEventName}
 */
export const Type = Object.freeze({
    DOM_CHAT_STAGE_FOUND: "DOM_CHAT_STAGE_FOUND",

    DOM_TURN_MUTATION: "DOM_TURN_MUTATION",
    DOM_TURN_COMPLETED: "DOM_TURN_COMPLETED",
    DOM_NEW_CHAT_DIALOG_FOUND: "DOM_NEW_CHAT_DIALOG_FOUND",

    APP_DOM_DESTROYED: "APP_DOM_DESTROYED",
    APP_ROUTE_EXIT: "APP_ROUTE_EXIT",
    APP_ROUTE_ENTERED: "APP_ROUTE_ENTERED",

    SEARCH_ROUTE_ENTERED: "SEARCH_ROUTE_ENTERED",
    SEARCH_ROUTE_EXIT: "SEARCH_ROUTE_EXIT",

    DOM_SIDEBAR_OPENED: "DOM_SIDEBAR_OPENED",
    DOM_SIDEBAR_CLOSED: "DOM_SIDEBAR_CLOSED",

    APP_VIEW_SWITCH: "APP_VIEW_SWITCH",
    APP_URL_UPDATE: "APP_URL_UPDATE",

    APP_CHAT_RENAMED: "APP_CHAT_RENAMED",
    APP_CHAT_DELETED: "APP_CHAT_DELETED",
    APP_CHAT_PINNED: "APP_CHAT_PINNED",
    APP_CHAT_UNPINNED: "APP_CHAT_UNPINNED",
    APP_DB_PURGE: "APP_DB_PURGE",

    NOTEBOOK_ROUTE_ENTERED: "NOTEBOOK_ROUTE_ENTERED",
    BROADCAST: "BROADCAST",
});

/**
 * Enum for custom event modes.
 * @readonly
 * @enum {CustomEventMode}
 */
export const Mode = Object.freeze({
    LIVE: "LIVE",
    ARCHIVE: "ARCHIVE",
    RESET_TO_LIVE: "RESET_TO_LIVE",
    BROADCAST_SYNC_HISTORY: "BROADCAST_SYNC_HISTORY",
    BROADCAST_SYNC_ACTIVITY: "BROADCAST_SYNC_ACTIVITY",
    BROWSER_URL_CHANGE: "BROWSER_URL_CHANGE",
});

/**
 * Dispatches a custom event on the window object.
 * @param {CustomEventName} eventName - Must be a value from the Type enum.
 * @param {object} detail - The data object to be passed in event.detail.
 * @param {string} [msg]
 * @returns {void}
 */
export function dispatch(eventName, detail, msg = "") {
    if (msg) console.log(msg);
    window.dispatchEvent(
        new CustomEvent(eventName, {
            detail: detail,
        }),
    );
}

/**
 * Active lifecycle groups mapping.
 *
 * WHY LIFE-CYCLE GROUPS AND ABORT SIGNALS ARE USED:
 * 1. Cleanup Simplification: Eliminates the need to track individual listener references.
 *    Calling `cleanupGroup(name)` instantly tears down all events/observers in that category.
 * 2. Zombie Prevention: Prevents leaks when SPA cleanup occurs during pending async tasks.
 *
 * @type {Object<string, AbortController>}
 */
const groups = {};

/**
 * Adds a window event listener attached to a specific group using AbortController.
 * @param {string} groupName
 * @param {CustomEventName | string} eventName
 * @param {EventListener} callback
 * @param {object} [opts={}]
 * @returns {void}
 */
export function listenGroup(groupName, eventName, callback, opts = {}) {
    if (!groups[groupName]) {
        groups[groupName] = new AbortController();
    }
    opts.signal = groups[groupName].signal;
    window.addEventListener(eventName, callback, opts);
}

/**
 * Instantly removes all listeners in a specific group.
 * @param {string} groupName
 * @returns {void}
 */
export function cleanupGroup(groupName) {
    if (groups[groupName]) {
        groups[groupName].abort();
        delete groups[groupName];
    }
}

/**
 * Returns the AbortSignal for a specific group.
 * Useful for tying non-event APIs (like MutationObserver) to the group lifecycle.
 * @param {string} groupName
 * @returns {AbortSignal}
 */
export function getGroupSignal(groupName) {
    if (!groups[groupName]) {
        groups[groupName] = new AbortController();
    }
    return groups[groupName].signal;
}

// The single BroadcastChannel instance for the entire program.
const bc = new BroadcastChannel(Type.BROADCAST);

/**
 * Broadcasts a message to all other tabs.
 * @param {Object} mode
 * @param {Object} [data]
 * @returns {void}
 */
export function broadcast(mode, data = {}) {
    bc.postMessage({
        ...data,
        mode,
        senderId: State.Session.instanceId,
    });
}

/**
 * Registers a listener on the shared BroadcastChannel.
 * Uses addEventListener (not onmessage) to support multiple callers.
 * @param {string} groupName
 * @param {Function} callback
 * @returns {void}
 */
export function onBroadcast(groupName, callback) {
    if (!groups[groupName]) {
        groups[groupName] = new AbortController();
    }
    const handler = (msg) => callback(msg.data);
    bc.addEventListener("message", handler, {
        signal: groups[groupName].signal,
    });
}
