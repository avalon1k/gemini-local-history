/* router.js */
import * as Events from "content/core/customEvents.js";
import { State } from "content/core/state.js";
import { initAppObservers, cleanupAppObservers } from "content/observers";
import * as Styles from "content/dom/viewStyles.js";
import * as Utils from "content/core/utils.js";

/**
 * Toggle observer lifecycle when the URL changes.
 * @param {string} url                  – The new location.
 * @returns {void}
 */
export function handleNavigation(url) {
    const onApp = isAppUrl(url);
    const onSearch = isSearchUrl(url);
    State.currentViewUrl = url; // Our view has changed, so we must update this.

    if (onApp && !State.appObserversActive) {
        initAppObservers();
    } else if (!onApp && State.appObserversActive) {
        cleanupAppObservers();
        Events.dispatch(Events.Type.APP_NAVIGATE_AWAY_FROM_APP, {});
    }
    if (onSearch) {
        Events.dispatch(Events.Type.APP_SEARCH_ROUTE, {}); // NOTE: caller guards (idempotent)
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
 * Determines if the current URL is a "search" URL.
 * @param {string} url
 * @returns {boolean}
 */
export function isSearchUrl(url) {
    return url.includes("/search");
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

/**
 * Programmatically loads and navigates to a selected archived/local chat URL.
 * Handles lock state, SPA popstate, flicker shielding, and view switch dispatching.
 * @param {string} clickedUrl - The URL of the chat to load.
 * @returns {Promise<void>}
 */
export async function navigateToChat(clickedUrl) {
    if (State.clickedUrlLock) return;
    State.clickedUrlLock = true;

    try {
        const onApp = window.location.href.includes("/app");

        if (!onApp) {
            // This is so we don't lose our liveView chat URL
            const url = clickedUrl === State.liveViewUrl ? clickedUrl : "/app";

            console.log(
                `Gemini Local History: Outside /app. Navigating to ${url} first.`,
            );

            // Toggle view flicker shield
            Styles.toggleViewFlicker(true);

            history.pushState(null, "", url);
            window.dispatchEvent(new Event("popstate"));

            // Wait for observers to re-init and wrap the newly rendered chat stage
            const pollForArchive = () => document.getElementById("archiveView");
            const { promise } = await Utils.waitForElement(pollForArchive, 100);
            await promise;
        }

        const mode =
            clickedUrl === State.liveViewUrl
                ? Events.Mode.LIVE
                : Events.Mode.ARCHIVE;

        Events.dispatch(
            Events.Type.APP_VIEW_SWITCH,
            /** @type {import("content/modules/views.js").ViewSwitchEvent} */
            { mode, url: clickedUrl },
        );
    } catch (e) {
        console.error("Gemini Local History: Navigation to chat failed:", e);
        State.clickedUrlLock = false;
    }
}
