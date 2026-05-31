/* core/router.js */
import * as Events from "content/core/events.js";
import * as ViewStyles from "content/dom/viewStyles.js";
import * as Utils from "content/core/utils.js";
import * as Selectors from "content/core/selectors.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

/**
 * Toggle observer lifecycle when the URL changes.
 * @param {string} url - The new location.
 * @returns {Promise<void>}
 */
export async function handleNavigation(url) {
    // Guard: ignore internal history.pushState() or history.replaceState()
    if (State.Nav.ignoreHistoryState) {
        State.Nav.ignoreHistoryState = false;
        return;
    }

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
        ViewStyles.removeArchiveStyles();

        // if we had a live chat, and navigated to delete routes -> live chat is gone
        if (urlMatchesDeleteRoute(url)) {
            Logger.Router.APP_DOM_DESTROYED();
            State.Nav.liveViewUrl = "";
            Events.dispatch(Events.Type.APP_DOM_DESTROYED, {});
        }
        Logger.Router.APP_ROUTE_EXIT();
        Events.dispatch(Events.Type.APP_ROUTE_EXIT, {});
    }

    // /search -> non-search
    if (wasOnSearch) {
        Logger.Router.SEARCH_ROUTE_EXIT();
        Events.dispatch(Events.Type.SEARCH_ROUTE_EXIT, {});
    }

    // non-app -> /app
    if (onApp) {
        Logger.Router.APP_ROUTE_ENTERED();
        Events.dispatch(Events.Type.APP_ROUTE_ENTERED, {});
        return;
    }

    if (onSearch) {
        Logger.Router.SEARCH_ROUTE_ENTERED();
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
export function urlMatchesNewChat(url) {
    return Boolean(url.match(/\/app($|\?)/));
}

/**
 * Resets relevant internal state, and dispatches an event to signal
 * that the /app DOM needs to be re-initialized.
 *
 * NOTE: This function is expected to be called when we are already on "/app",
 * but have stale view state. (e.g. "New Chat" btn)
 *
 * NOTE: exported for globalClick.js
 * @returns {void}
 */
export function resetToLive() {
    const url = window.location.href;

    // Reset navigation state
    State.Nav.liveViewUrl = "";
    State.Nav.currentViewUrl = url;

    Events.dispatch(Events.Type.APP_VIEW_SWITCH, {
        mode: Events.Mode.RESET_TO_LIVE,
        url,
    });
}

/**
 * Routes that delete #liveView and the wrapper DOM.
 */
const routesThatDeleteApp = [
    "/notebook/",
    "/notebooks/create",
    "/images",
    "/library",
    "/mystuff",
    "/notebooks/view",
    "/gems/view",
];

/**
 * Checks if a URL matches any route that triggers a state reset.
 * @param {string} url
 * @returns {boolean}
 */
function urlMatchesDeleteRoute(url) {
    return routesThatDeleteApp.some((route) => url.includes(route));
}

/**
 * Programmatically loads and navigates to a selected archived/live chat URL.
 * Handles the navigating lock, SPA popstate, flicker shielding, and
 * view switch dispatching.
 *
 * NOTE: State.Nav.navigatingToChat is released by views.js::handleViewSwitch()
 * after the full async render chain completes. See state.js for rationale.
 *
 * @param {string} chatUrl - The URL of the chat to load (works on archive, or live)
 * @returns {Promise<void>}
 */
export async function navigateToChat(chatUrl) {
    if (State.Nav.navigatingToChat) return;
    State.Nav.navigatingToChat = true;

    try {
        const onApp = isAppUrl(window.location.href);

        // If we're not on an app URL, we need to navigate to one to regenerate the wrapper DOM.
        if (!onApp) {
            // Logic to not kill the existing liveView.
            const restoreUrl =
                chatUrl === State.Nav.liveViewUrl ? chatUrl : "/app";

            Logger.Router.LOG_OUTSIDE_APP(restoreUrl);

            ViewStyles.toggleViewFlicker(true);

            // Delete the stale notebook chat history to prevent the observer from binding to it during the transition
            if (isNotebookSetupUrl(window.location.href)) {
                document
                    .querySelector(Selectors.Gemini.CHAT_STAGE_HISTORY)
                    ?.remove();
            }

            // We go to "/app" or "/app/<hash>" to get the elements we need to re-build the wrapper DOM
            // (handleNavigation() dispatches APP_ROUTE_ENTERED -> appObserver() inits)
            history.pushState(null, "", restoreUrl);
            window.dispatchEvent(new Event("popstate"));

            // Wait for observers to re-init and wrap the newly rendered chat stage
            const pollForArchive = () => {
                if (!isAppUrl(window.location.href)) {
                    return "ABORTED";
                }
                return document.querySelector("#archiveView");
            };
            const result = await Utils.waitForElement(pollForArchive, 100);
            if (result === "ABORTED") {
                State.Nav.navigatingToChat = false;
                ViewStyles.toggleViewFlicker(false);
                return;
            }
        }

        const mode =
            chatUrl === State.Nav.liveViewUrl
                ? Events.Mode.LIVE
                : Events.Mode.ARCHIVE;

        // set this early, so that subsequent navigations reset it gracefully
        State.Nav.currentViewUrl = chatUrl;
        Events.dispatch(
            Events.Type.APP_VIEW_SWITCH,
            /** @type {import("content/modules/views.js").ViewSwitchEvent} */
            { mode, url: chatUrl },
        );
    } catch (e) {
        Logger.Router.ERR_NAV_FAILED(e);
        State.Nav.navigatingToChat = false;
    }
}
