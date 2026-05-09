/* router.js */
import { State } from "content/core/state.js";
import * as Find from "content/dom/finder.js";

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

    if (State.liveViewUrl && urlMatchesDeleteRoute(url)) {
        State.liveViewUrl = ""; // this is to make sure `mode` in handleSidebarClick() works off of current information.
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

/**
 * Checks if a URL matches any route that triggers a state reset.
 * @param {string} url
 * @returns {boolean}
 */
function urlMatchesDeleteRoute(url) {
    return routesThatDeleteApp.some((route) => url.includes(route));
}

/**
 * List of routes that should trigger an application state reset.
 */
const routesThatDeleteApp = ["/mystuff", "/notebooks/view", "/gems/view"];
