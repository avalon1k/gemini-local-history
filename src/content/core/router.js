/* core/router.js */
import * as Events from "content/core/events.js";
import * as ViewStyles from "content/dom/viewStyles.js";
import * as Utils from "content/core/utils.js";
import { resetLiveViewItemSelection } from "content/modules/sidebar.js"
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

/**
 * TODO: This does not work on mobile.
 * I think we just need to add new selectors in globalClick.js
 * Mobile has icon back/forward buttons.
 * Desktop only has browser back/forward btns.
 * 
 * Toggle observer lifecycle when the URL changes.
 * @param {string} url - The new location.
 * @returns {void}
 */
export function handleNavigation(url) {
    const prevUrl = State.Nav.currentViewUrl;
    State.Nav.currentViewUrl = url;

    const onApp = isAppUrl(url);
    const onSearch = isSearchUrl(url);
    const wasOnSearch = State.Search.active;
    const wasOnApp = State.Observers.appActive;

    // /app -> /app/<hash> || /app/<hash> -> /app (ignore)
    if (onApp && wasOnApp) {
        // Exception: Navigating from notebook chat /app/<hash> -> /app.
        // Notebooks' "New Chat" skips the "Confirm" dialog, so globalClick.js doesn't catch it.
        if (urlMatchesNewChat(url) && !urlMatchesNewChat(prevUrl)) {
            resetToLive();
        }
        return;
    }

    // /app -> non-app
    if (wasOnApp) {
        // if we had a live chat, and navigated to delete routes -> live chat is gone
        if (State.Nav.liveViewUrl && urlMatchesDeleteRoute(url)) {
            State.Nav.liveViewUrl = "";
            // TODO: this is a layer breach (should not be here)
            resetLiveViewItemSelection();
        }

        // TODO: this is a layer breach (should not be here)
        ViewStyles.removeArchiveStyles(); // safe
        Logger.Route.APP_ROUTE_EXIT();
        Events.dispatch(Events.Type.APP_ROUTE_EXIT, {});
    }

    // /search -> non-search
    if (wasOnSearch) {
        Logger.Route.SEARCH_ROUTE_EXIT();
        Events.dispatch(Events.Type.SEARCH_ROUTE_EXIT, {});
    }

    // non-app -> /app
    if (onApp) {
        Logger.Route.APP_ROUTE_ENTERED();
        Events.dispatch(Events.Type.APP_ROUTE_ENTERED, {});
        return;
    }

    if (onSearch) {
        Logger.Route.SEARCH_ROUTE_ENTERED();
        Events.dispatch(Events.Type.SEARCH_ROUTE_ENTERED, {});
        return;
    }

    if (isNotebookSetupUrl(url)) {
        Events.dispatch(Events.Type.NOTEBOOK_ROUTE_ENTERED, {});
        return;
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
 * Determines if the URL is a notebook setup page: /notebook/<hash>.
 * Does NOT match /notebooks/create.
 * @param {string} url
 * @returns {boolean}
 */
export function isNotebookSetupUrl(url) {
    return Boolean(url.match(/\/notebook\/[^/]+/));
}

/**
 * Determines if the URL is the generic /app root (no chat ID).
 * Indicates the user is on a fresh/new chat page.
 * @param {string} url
 * @returns {boolean}
 */
function urlMatchesNewChat(url) {
    return Boolean(url.match(/\/app($|\?)/));
}

/**
 * Resets relevant internal state, and dispatches an event to signal
 * that the /app DOM needs to be re-initialized.
 * 
 * NOTE: exported for globalClick.js
 * @returns {void}
 */
export function resetToLive() {
    let url = window.location.href;

    url = url.replace(/#archive=[^/]*/, "");

    // Reset navigation state
    State.Nav.liveViewUrl = "";
    State.Nav.currentViewUrl = url;
    history.pushState(null, "", url);

    Events.dispatch(Events.Type.APP_ROUTE_EXIT, {});
    // NOTE: we do not APP_ROUTE_ENTER here, because the next /app/<hash> will automatically do that for us.
    Events.dispatch(Events.Type.APP_VIEW_SWITCH, {
        mode: Events.Mode.RESET_TO_LIVE,
        url,
    });
}

/**
 * Routes that delete #liveView and the wrapper DOM.
 */
const routesThatDeleteApp = ["/notebooks/create", "/images", "/library", "/mystuff", "/notebooks/view", "/gems/view"];

/**
 * Checks if a URL matches any route that triggers a state reset.
 * @param {string} url
 * @returns {boolean}
 */
function urlMatchesDeleteRoute(url) {
    return routesThatDeleteApp.some((route) => url.includes(route));
}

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
        const onApp = isAppUrl(window.location.href);

        // If we're not on an app URL, we need to navigate to one to regenerate the wrapper DOM.
        if (!onApp) {
            // Logic to not kill the existing liveView.
            const restoreUrl =
                clickedUrl === State.Nav.liveViewUrl ? clickedUrl : "/app";

            Logger.Router.LOG_OUTSIDE_APP(restoreUrl);
            ViewStyles.toggleViewFlicker(true);

            history.pushState(null, "", restoreUrl);
            window.dispatchEvent(new Event("popstate"));

            // Wait for observers to re-init and wrap the newly rendered chat stage
            const pollForArchive = () => document.getElementById("archiveView");
            await Utils.waitForElement(pollForArchive, 100);
        }

        const mode =
            clickedUrl === State.Nav.liveViewUrl
                ? Events.Mode.LIVE
                : Events.Mode.ARCHIVE;

        // OPTIONAL: makes archives URLs show in URL bar
        if (mode === Events.Mode.ARCHIVE) {
            const hash = clickedUrl.split("/app/")[1];
            const archiveUrl = clickedUrl.replace(`/app/${hash}`, `/app#archive=${hash}`);

            history.pushState(null, "", archiveUrl);

        } else {
            history.pushState(null, "", clickedUrl);
        }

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

