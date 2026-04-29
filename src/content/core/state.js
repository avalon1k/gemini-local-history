/* state.js */

/**
 * @typedef {Object} State
 * @property {WeakSet} processedTurns
 * @property {WeakSet} processedConfirmButtons
 * @property {string} previousClickedUrl
 */

/**
 * Global mutable state shared across modules.
 * Keep this minimal and focused on cross-module concerns only.
 */
export const State = {
    /** Tracks processed turn containers to prevent duplicate saves */
    processedTurns: new WeakSet(),

    /** Tracks processed confirm buttons to avoid duplicate bindings */
    processedConfirmButtons: new WeakSet(),

    /** Tracks last clicked sidebar URL for selection guards */
    previousClickedUrl: window.location.href,
};
