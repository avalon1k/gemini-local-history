/* core/router.js */

import * as Events from "content/core/events.js";
import * as ViewStyles from "content/dom/viewStyles.js";
import * as Utils from "content/core/utils.js";
import * as Selectors from "content/core/selectors.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

// CHORE: router.js should be moved out of core/
// it has outgrown core/

// TODO: Investigate edge case where user sends a chat on an stale/deleted hash.
// We currently scrape this gracefully as a fresh chat, but we need to confirm whether it merges/upserts or duplicates in the DB.

/**
 * ============================================================================
 * ⚠️ ROUTE DISPATCHER (MOST IMPORTANT & COMPLEX FUNCTION IN THE PROJECT) ⚠️
 * ============================================================================
 * This function is the central routing state manager and event dispatcher.
 * It contains NO business or DOM logic. It only "shouts what it sees" via
 * event dispatches and updates global state variables.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * 📌 ROUTE CLASSIFICATIONS & DOM LIFECYCLE
 * ────────────────────────────────────────────────────────────────────────────
 * - ALL non-app routes destroy the /app DOM, orphaning all chat stage refs.
 * - We can only trust the chat turn DOM when the current URL is an /app route.
 *
 * 1. APP ROUTES:
 *    - /app                         -> Gemini default entry point. Fresh greeting.
 *    - /app/<hash>                  -> Active conversation.
 *    - /u/<number>/app[/<hash>]     -> Workspace accounts.
 *
 * 2. RECOVERABLE ROUTES (/app DOM is destroyed but session is memory-active):
 *    - /search, /daily-brief, /personalization-settings, /sharing.
 *    - Navigating back to /app/<hash> successfully recovers the live conversation.
 *
 * 3. DELETE ROUTES (/app DOM is destroyed and session state is wiped by Gemini):
 *    - /notebooks/view, /images, /library, /mystuff, /gems/view.
 *    - Navigating back to an active chat hash from these fails to restore the session.
 *    - Gemini displays a stale greeting page on the old URL hash (with slightly
 *      offset styles) where you can only start a fresh conversation (url will swap to the new).
 *
 * 4. NOTEBOOK SETUP TEMPLATES:
 *    - /notebook/<hash>.
 *    - Renders an identical chat stage DOM. However, when the first prompt is sent,
 *      Gemini performs a re-route to /app/<new_hash> which completely destroys the DOM.
 *
 * 5. IMAGES:
 *    - /images also renders an identical chat stage DOM,
 *      but upon first chat it destroys the DOM and re-routes to -> /app/<hash>.
 *    - Our existing logic then handles it gracefully. We can ignore.
 *
 * 6. VIDEOS:
 *    - "Videos" button in the sidebar just re-routes to /app.
 *    - We handle this with a global click listener since
 *      it can bypass the SPA router on /app -> /app (no navigation event to hook).
 *      Functionally this is the same as the "New Chat" button,
 *      which also re-routes to /app and is handled by the same click listener.
 *      We then gracefully handle it like a normal /app chat.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * 📌 PARTNER SYSTEMS
 * ────────────────────────────────────────────────────────────────────────────
 * LISTENERS:
 * - observers.js:   Initialize/tear down observers.
 * - sidebar.js :    Reset sidebar selection.
 * - search.js :     Manage search state.
 *
 * PUSHERS:
 * - globalClick.js:   Catches clicks on links that can bypass the SPA router
 *                     Triggers resetToLive() which pushes "/app" -> which we intercept here.
 *
 * - navigateToChat(): Pushes /app to rebuild the DOM for archive view swaps
 *                     from non-app route origins.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * 📌 STRUCTURE & PROCESS FLOW
 * ────────────────────────────────────────────────────────────────────────────
 * The sequential order of the execution blocks is highly deliberate:
 *
 *   1. Notebook State Reset: Must intercept first (pre-flight check) to reset
 *      stale activeUrl or pendingTitle metadata whenever leaving a notebook
 *      context (either to a new chat or a delete route). Because these transitions
 *      can span non-app to non-app routes (e.g. /notebook/<hash> -> delete route)
 *      or internal app routes (e.g. /app/<notebook_hash> -> /app), handling them
 *      at the top keeps the rest of the lifecycle transitions completely decoupled.
 *
 *   2. Exits: Search/app cleanups must run to cleanup relevant state/DOM/observers
 *             and bail from async tasks, like polls.
 *
 *   3. Entries: Setup of DOM/state/observers (Final pass, do not fall through).
 *
 * ────────────────────────────────────────────────────────────────────────────
 * 📌 SCENARIOS & RATIONALE (Edge-Cases We Fight Against)
 * ────────────────────────────────────────────────────────────────────────────
 * CASE: Notebook Chat -> New Chat Root
 *   - /app/<notebook_hash> -> /app (e.g. Clicking "New Chat" inside live notebook chat)
 *   - Rationale: Unlike normal chats (where "New Chat" opens a confirm dialog
 *                handled by globalClick.js), notebook chats instantly re-route to /app. (Gemini BUG)
 *                Because the route stays on /app, we cannot handle this in exits. We
 *                must destroy the observers here (APP_DOM_DESTROYED) to prevent them
 *                from being orphaned on the subsequent /app -> /app/<hash> re-route.
 *
 * CASE: Normal Chat -> New Chat Root
 *   - /app/<hash> -> /app
 *   - Rationale: We keep the observers running because the chat stage container is not
 *                destroyed, avoiding unnecessary observer initialization.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * 📌 ADDITIONAL:
 * ────────────────────────────────────────────────────────────────────────────
 * - Archive navigation does not change browser url.
 *   Archive navigation is managed internally using state.
 * ────────────────────────────────────────────────────────────────────────────
 *
 * @param {string} url - The new URL from `browser.webNavigation.onHistoryStateUpdated`
 * @returns {Promise<void>}
 */
export async function handleNavigation(url) {
    // Guard: ignore internal history updates
    if (State.Nav.ignoreHistoryState) {
        State.Nav.ignoreHistoryState = false;
        return;
    }

    //─────── DEFINE CONDITIONS ────────────────────────────────────────────────────────────────
    const previousViewUrl = State.Nav.currentViewUrl;
    State.Nav.currentViewUrl = url;

    const onApp = isAppUrl(url);
    const wasOnApp = isAppUrl(previousViewUrl);

    const onSearch = isSearchUrl(url);
    const wasOnSearch = isSearchUrl(previousViewUrl);

    const notebookStateActive = State.Notebooks.isActive;

    const isEnteringApp = !wasOnApp && onApp; // non-app route -> /app
    const isExitingApp = wasOnApp && !onApp; // /app -> non-app

    const isEnteringSearch = !wasOnSearch && onSearch; // !wasOnSearch is defensive
    const isExitingSearch = wasOnSearch && !onSearch; // !onSearch is defensive

    const isEnteringNotebookSetup = isNotebookSetupUrl(url);
    //───────────────────────────────────────────────────────────────────────────────────────────

    // 1. Notebook state (must be handled first)
    if (notebookStateActive) {
        const isNewChat = urlMatchesNewChat(url);
        const isDeleteRoute = urlMatchesDeleteRoute(url);

        if (isNewChat || isDeleteRoute) {
            Logger.Router.LOG_NOTEBOOK_STATE_RESET();

            State.Notebooks.title = "";
            State.Nav.liveViewUrl = "";

            Events.dispatch(Events.Type.APP_DOM_DESTROYED, {
                liveViewDestroyed: true,
            });

            if (isNewChat) {
                // TODO @priority(medium): [LIVE] badge on notebook chats are not disappearing on this case.
                // - make notebook chat
                // - click "New Chat"
                return; // Do not fall through. No other routing conditions can be valid.
            }
        }
    }

    // 2. Exits (Clean up previous routes, then fall through)
    if (isExitingSearch) {
        Logger.Router.LOG_SEARCH_ROUTE_EXIT();
        // cleanup search state
        Events.dispatch(Events.Type.SEARCH_ROUTE_EXIT, {});
    }

    if (isExitingApp) {
        ViewStyles.removeArchiveStyles(); // CHORE: this is a layer breach
        let liveViewDestroyed = false;

        // if we had a live chat, and navigated to delete routes -> live chat is gone
        if (urlMatchesDeleteRoute(url)) {
            State.Nav.liveViewUrl = "";
            liveViewDestroyed = true;
        }
        Logger.Router.LOG_APP_DOM_DESTROYED();
        // cleanup app observers and remove sidebar selections.
        Events.dispatch(Events.Type.APP_DOM_DESTROYED, { liveViewDestroyed });
    }

    // 3. Entries (Final pass, do not fall through)
    if (isEnteringSearch) {
        Logger.Router.LOG_SEARCH_ROUTE_ENTERED();
        // Initialize /search DOM and state
        Events.dispatch(Events.Type.SEARCH_ROUTE_ENTERED, {});
        return;
    }

    if (isEnteringApp) {
        Logger.Router.LOG_APP_ROUTE_ENTERED();
        // Initialize app observers
        Events.dispatch(Events.Type.APP_ROUTE_ENTERED, {});
        return;
    }

    if (isEnteringNotebookSetup) {
        Logger.Router.LOG_NOTEBOOK_ROUTE_ENTERED();
        // Initialize notebook state
        Events.dispatch(Events.Type.NOTEBOOK_ROUTE_ENTERED, {});
        return;
    }

    // SAFE TO IGNORE THIS
    //
    // Recovery guard: re-initialize app observers if we're on an /app route but they've been torn down.
    // Fixes case:
    // - create notebook chat
    // - click "New Chat"
    // - click on archive -> #archiveView was destroyed due to gemini's buggy navigation hops.
    if (onApp && !State.Observers.appActive) {
        Logger.Router.LOG_APP_ROUTE_ENTERED();
        Events.dispatch(Events.Type.APP_ROUTE_ENTERED, {});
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
 *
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
 * Navigates the view to a selected archived/live chat URL.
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

            // Delete the full chat window to prevent the observer from binding to it during the transition
            if (isNotebookSetupUrl(window.location.href)) {
                document
                    .querySelector(Selectors.Gemini.CHAT_STAGE_WINDOW)
                    ?.remove();

                // clearing Notebooks.isActive so handleNavigation doesn't hit isNewChat → return on the internal /app push
                State.Notebooks.title = "";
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

        // TODO @priority(high): notebook chat archives are not rendering.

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
