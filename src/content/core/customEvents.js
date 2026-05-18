/* customEvents.js */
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

    DOM_TURN_COMPLETED: "DOM_TURN_COMPLETED",
    DOM_TURN_COMPLETED_SIGNAL: "DOM_TURN_COMPLETED_SIGNAL",

    DOM_NEW_CHAT_DIALOG_FOUND: "DOM_NEW_CHAT_DIALOG_FOUND",

    APP_NAVIGATE_AWAY_FROM_APP: "APP_NAVIGATE_AWAY_FROM_APP",
    APP_SEARCH_ROUTE: "APP_SEARCH_ROUTE",

    DOM_SIDEBAR_OPENED: "DOM_SIDEBAR_OPENED",
    DOM_SIDEBAR_CLOSED: "DOM_SIDEBAR_CLOSED",

    APP_VIEW_SWITCH: "APP_VIEW_SWITCH",
    APP_URL_UPDATE: "APP_URL_UPDATE",

    APP_CHAT_RENAMED: "APP_CHAT_RENAMED",
    APP_CHAT_DELETED: "APP_CHAT_DELETED",
    APP_CHAT_PINNED: "APP_CHAT_PINNED",
    APP_CHAT_UNPINNED: "APP_CHAT_UNPINNED",

    BROADCAST: "BROADCAST",
});

/**
 * Enum for custom event names.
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
 *
 * @param {CustomEventName} eventName - Must be a value from the EVENTS enum.
 * @param {object} detail - The data object to be passed in event.detail.
 * @param {string} msg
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
 * @param {CustomEventName} eventName
 * @param {EventListener} callback
 * @returns {function(): void}
 */
export function listen(eventName, callback) {
    window.addEventListener(eventName, callback);

    return () => {
        window.removeEventListener(eventName, callback);
    };
}

// This is the ONLY broadcast instance in the program
const bc = new BroadcastChannel(Type.BROADCAST);

/**
 * @param {Object} mode
 * @param {Object} data
 * @returns {void}
 */
export function broadcast(mode, data = {}) {
    bc.postMessage({
        ...data,
        mode,
        senderId: State.instanceId,
    });
}

/**
 * TODO: FOOTGUN! This is not able to be used more than once due to `bc =` assignment.
 *
 * @param {Function} callback
 * @returns {void}
 */
export function onBroadcast(callback) {
    bc.onmessage = (msg) => {
        console.log("onMessage senderId: ", msg.data.senderId);
        callback(msg.data);
    };
}
