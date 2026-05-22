/* core/router.js */
import * as Events from "content/core/customEvents.js";
import * as Styles from "content/dom/viewStyles.js";
import * as Utils from "content/core/utils.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";
import { removeArchiveStyles } from "content/dom/viewStyles.js";
import { initAppObservers, cleanupAppObservers } from "content/observers";

/**
 * Toggle observer lifecycle when the URL changes.
 * @param {string} url - The new location.
 * @returns {void}
 */
export function handleNavigation(url) {
    State.Nav.currentViewUrl = url;
    const onApp = isAppUrl(url);
    const onSearch = isSearchUrl(url);
    const shouldCleanup = State.Observers.appActive;

    // /app -> /app/<hash> || /app/<hash> -> /app (ignore)
    if (onApp && shouldCleanup) {
        console.log("onApp && shouldCleanup (ignore)");
        return;
    }

    if (onApp && !shouldCleanup) {
        console.log("onApp && !shouldCleanup");
        initAppObservers();
        return;
    }

    if (!onApp && shouldCleanup) {
        console.log("!onApp && shouldCleanup");
        removeArchiveStyles(); // safe
        cleanupAppObservers();
        Events.dispatch(Events.Type.APP_NAVIGATE_AWAY_FROM_APP, {});
    }

    // if we had a live chat, and navigated to delete routes -> live chat is gone
    if (State.Nav.liveViewUrl && urlMatchesDeleteRoute(url)) {
        State.Nav.liveViewUrl = "";
        return;
    }

    if (onSearch) {
        Events.dispatch(Events.Type.APP_SEARCH_ROUTE, {});
        return;
    }

    // if we just navigated to /app (New Chat), clear any existing liveViewUrl that we had
    if (urlMatchesNewChat(url)) {
        State.Nav.liveViewUrl = "";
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
 * Determines if the URL is the generic /app root (no chat ID).
 * Indicates the user is on a fresh/new chat page.
 * @param {string} url
 * @returns {boolean}
 */
export function urlMatchesNewChat(url) {
    return Boolean(url.match(/\/app($|\?)/));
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
 * Routes that delete #liveView and the wrapper DOM.
 */
const routesThatDeleteApp = ["/mystuff", "/notebooks/view", "/gems/view"];

/**
 * Programmatically loads and navigates to a selected archived/local chat URL.
 * Handles the navigating lock, SPA popstate, flicker shielding, and
 * view switch dispatching.
 *
 * NOTE: State.Nav.navigating is released by views.js::handleViewSwitch()
 * after the full async render chain completes. See state.js for rationale.
 *
 * @param {string} clickedUrl - The URL of the chat to load.
 * @returns {Promise<void>}
 */
export async function navigateToChat(clickedUrl) {
    if (State.Nav.navigating) return;
    State.Nav.navigating = true;

    try {
        const onApp = window.location.href.includes("/app");

        if (!onApp) {
            const url =
                clickedUrl === State.Nav.liveViewUrl ? clickedUrl : "/app";

            Logger.Router.LOG_OUTSIDE_APP(url);
            Styles.toggleViewFlicker(true);

            history.pushState(null, "", url);
            window.dispatchEvent(new Event("popstate"));

            // Wait for observers to re-init and wrap the newly rendered chat stage
            const pollForArchive = () => document.getElementById("archiveView");
            const { promise } = await Utils.waitForElement(pollForArchive, 100);
            await promise;
        }

        const mode =
            clickedUrl === State.Nav.liveViewUrl
                ? Events.Mode.LIVE
                : Events.Mode.ARCHIVE;

        Events.dispatch(
            Events.Type.APP_VIEW_SWITCH,
            /** @type {import("content/modules/views.js").ViewSwitchEvent} */
            { mode, url: clickedUrl },
        );
    } catch (e) {
        Logger.Router.ERR_NAV_FAILED(e);
        State.Nav.navigating = false;
    }
}
