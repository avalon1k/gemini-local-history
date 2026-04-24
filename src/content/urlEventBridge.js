/* urlEventBridge.js */
/**
 * Dispatches a custom "gemini-url-touched" event to the window.
 */
const notify = () => {
    window.dispatchEvent(
        new CustomEvent("gemini-url-touched", {
            detail: { url: window.location.href },
        }),
    );
};

/**
 * Hijacks the browser's History API to detect URL changes.
 */
export function installUrlEventBridge() {
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    /** * @this {History}
     * @param {any[]} args
     */
    history.replaceState = function (...args) {
        const result = originalReplaceState.apply(
            this,
            /** @type {any} */ (args),
        );
        notify();
        return result;
    };

    /** * @this {History}
     * @param {any[]} args
     */
    history.pushState = function (...args) {
        const result = originalPushState.apply(this, /** @type {any} */ (args));
        notify();
        return result;
    };

    window.addEventListener("popstate", notify);
}
