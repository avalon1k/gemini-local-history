/* router.js */
import { State } from "content/core/state.js";

/**
 * Toggle observer lifecycle when the URL changes.
 * @param {string} url                  – The new location.
 * @param {function():Promise<void>} initObservers   – Starts all observers and polls
 * @param {function():void} cleanupObservers – Stops all observers and polls
 */
export function handleNavigation(url, initObservers, cleanupObservers) {
    const onApp = isAppUrl(url);
    if (onApp && !State.observersActive) {
        initObservers();
        State.observersActive = true;
    } else if (!onApp && State.observersActive) {
        cleanupObservers();
        State.observersActive = false;
    }
}

/**
 * Determines if the current URL is an "app" URL that requires the extension.
 * @param {string} url
 * @returns {boolean}
 */
export function isAppUrl(url) {
    return url.includes("/app");
}
