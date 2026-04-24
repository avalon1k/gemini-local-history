/* urlEventBridge.js */

/**
 * Hijacks the browser's History API to detect URL changes.
 * @returns {void}
 */
export function installUrlEventBridge() {
    // Store pointers to the history methods
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    /* MONKEY PATCH history methods */
    /** * @this {History}
     * @param {any[]} args
     */
    history.replaceState = function (...args) {
        /**
         * Use .apply() to restore the 'this' context to the history object.
         * Without this, the call would be an 'illegal invocation' because
         * the internal C++ code guards the 'history' pointer.
         */
        const result = originalReplaceState.apply(
            this,
            /** @type {any} */ (args),
        );
        notify(); // Execute custom trigger after state change
        return result;
    };

    /* Optionally patch this one too just to be safe. */
    /** * @this {History}
     * @param {any[]} args
     */
    history.pushState = function (...args) {
        const result = originalPushState.apply(this, /** @type {any} */ (args));
        notify();
        return result;
    };

    // Detects when the user navigates away from the page using browser buttons
    // (Back/Forward) so the overlay state can be synchronized or cleaned up
    window.addEventListener("popstate", notify);

    window.addEventListener("gemini-url-touched", handleUrlEventBridge);
}

/**
 * Dispatches a custom "gemini-url-touched" event to the window.
 * @private
 */
function notify() {
    window.dispatchEvent(
        new CustomEvent("gemini-url-touched", {
            detail: { url: window.location.href },
        }),
    );
}

/**
 * Handles URL bridge events.
 * If the user navigates to /app while an archive is displayed,
 * force the UI back to live mode.
 *
 * @param {Event} _event
 * @returns {void}
 */
function handleUrlEventBridge(_event) {
    /**
     * @param {CustomEvent} event - The custom bridge event.
     * @param {object} event.detail - The event payload.
     * @param {string} event.detail.url - The current window location.
     */
    const archiveView = document.querySelector("#archiveView");
    if (!(archiveView instanceof HTMLElement)) return;

    // Condition 1: Is an archive currently visible?
    if (archiveView.style.display !== "block") return;

    // Condition 2: Is the browser now at the main app endpoint?
    // We check the actual window state for maximum accuracy.
    if (window.location.href !== "https://gemini.google.com/app") return;

    /**
     * Logic: If both conditions are met, the user has navigated "home"
     * while an archive was open. We must force the UI back to live mode.
     */
    window.dispatchEvent(
        new CustomEvent("gemini-history-swap", {
            detail: {
                mode: "RESET_TO_LIVE",
                url: window.location.href,
                reason: "url-reset",
            },
        }),
    );
}
