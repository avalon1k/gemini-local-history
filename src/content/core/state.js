/* state.js */
import * as Events from "content/core/customEvents.js";

/**
 * @typedef {Object} State
 * @property {WeakSet} processedTurns
 * @property {WeakSet} processedConfirmButtons
 * @property {string} previousClickedUrl
 * @property {string} email
 */

/**
 * Global mutable state shared across modules.
 * Keep this minimal and focused on cross-module concerns only.
 */
export const State = {
    // Tracks processed turn containers to prevent duplicate saves
    processedTurns: new Set(),

    // Tracks processed confirm buttons to avoid duplicate bindings
    processedConfirmButtons: new Set(),

    // Persistent set to track processed stylesheets across function calls.
    processedSheets: new Set(),

    // Tracks last clicked sidebar URL for selection guards */
    previousClickedUrl: window.location.href,

    // Email found in the google profile picture aria-label */
    email: "",

    // Tracks unique urls found when scraping turn completion.
    // (used to determine when to send APP_URL_UPDATE events)
    browserUrl: new Set(),

    instanceId: Math.random().toString(36).substr(2, 9),
};
