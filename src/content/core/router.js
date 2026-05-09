/* router.js */
import * as Events from "content/core/customEvents.js";
import { State } from "content/core/state.js";
import { initObservers, cleanupObservers } from "content/observers";

/**
 * Toggle observer lifecycle when the URL changes.
 * @param {string} url                  – The new location.
 * @returns {void}
 */
export function handleNavigation(url) {
    const onApp = isAppUrl(url);
    State.currentViewUrl = url; // Our view has changed, so we must update this.

    if (onApp && !State.observersActive) {
        initObservers();
        State.observersActive = true;
    } else if (!onApp && State.observersActive) {
        State.observersActive = false;
        cleanupObservers();
        Events.dispatch(Events.Type.APP_NAVIGATE_AWAY_FROM_APP, {});
    }
    if (State.liveViewUrl && urlMatchesDeleteRoute(url)) {
        State.liveViewUrl = ""; // live view was deleted :(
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
 * These delete #liveView, and the rest of the wrapper DOM.
 * The others temporarily delete the wrapper DOM, but browser back/forward btns are able to restore it. (somehow.)
 */
const routesThatDeleteApp = ["/mystuff", "/notebooks/view", "/gems/view"];
