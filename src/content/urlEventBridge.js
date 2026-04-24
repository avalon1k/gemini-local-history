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

    // Catch standard hardware/browser navigation (Back/Forward buttons)
    window.addEventListener("popstate", notify);
} /* urlEventBridge.js */

/**
 * Dispatches a custom "gemini-url-touched" event to the window.
 * @private
 */
const notify = () => {
    window.dispatchEvent(
        new CustomEvent("gemini-url-touched", {
            detail: { url: window.location.href },
        }),
    );
};
