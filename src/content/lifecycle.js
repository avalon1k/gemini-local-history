/* core/lifecycle.js */
import * as Utils from "content/core/utils.js";
import * as Find from "content/dom/finder.js";
import * as Router from "content/core/router.js";
import * as Events from "content/core/events.js";
import * as Observers from "content/observers/observers.js";
import * as Search from "content/modules/search.js";
import * as Db from "content/db.js";
import * as ViewStyles from "content/dom/viewStyles.js";
import * as Views from "content/modules/views.js";
import * as GlobalClick from "content/modules/globalClick.js";
import * as NotebookScraper from "content/scrapers/notebookScraper.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

let browserListener = null;

/**
 * Starts the extension: opens the DB, initializes all observers,
 * and registers the browser message listener for SPA navigation.
 * @returns {Promise<void>}
 */
export async function startExtension() {
    Logger.Lifecycle.LOG_STARTING();
    try {
        await Db.initDB();

        // Seed initial URL state so we don't start on "" or stale value.
        // handles: live chat -> refresh tab -> click archive (passes guard: clickedUrl === currentViewUrl)
        const href = window.location.href;
        State.Nav.currentViewUrl =
            Router.isAppUrl(href) && !Router.urlMatchesNewChat(href)
                ? href.replace(/\/app.*/, "/app")
                : href;

        // Setup /search listeners
        Search.setupListeners();

        // Setup notebook title scraping listener
        NotebookScraper.setupListeners();

        // Setup /app listeners (views), and immediately init global observers (sidebar, overlays, styles)
        Observers.setupListeners();

        // Setup app-view switching listener
        Views.setupListeners();

        // Setup Global click listener
        GlobalClick.setupListeners();

        // Initial check for /app, /search, or /notebook/<hash> (before message listener is ready)
        if (Router.isAppUrl(window.location.href)) {
            Events.dispatch(Events.Type.APP_ROUTE_ENTERED, {});
        } else if (Router.isSearchUrl(window.location.href)) {
            Events.dispatch(Events.Type.SEARCH_ROUTE_ENTERED, {});
        } else if (Router.isNotebookSetupUrl(window.location.href)) {
            Events.dispatch(Events.Type.NOTEBOOK_ROUTE_ENTERED, {});
        }

        const handleBrowserMessage = (message) => {
            if (message.type === Events.Mode.BROWSER_URL_CHANGE) {
                Logger.Lifecycle.LOG_SPA_NAV(message.url);
                Router.handleNavigation(message.url);
            }
        };

        browserListener = handleBrowserMessage;
        browser.runtime.onMessage.addListener(browserListener);

        Logger.Lifecycle.LOG_STARTED();
    } catch (e) {
        Logger.Lifecycle.ERR_BOOTSTRAP(e);
    }
}

/**
 * Tears down all extension observers, removes injected DOM, and
 * resets the minimal state required for a clean restart.
 *
 * CHORE: we should probably be cleaning up the CSS as well.
 * @returns {void}
 */
export function cleanupExtension() {
    Logger.Lifecycle.LOG_CLEANUP();

    Find.nativeNotebooks()?.classList.remove("glh-notebook-hidden");

    Utils.removeElementsByClass("glh-element");

    Utils.unwrapElement(document.querySelector("#liveView"));

    ViewStyles.showInputArea();

    Observers.cleanup();
    Search.cleanup();

    removeBrowserListener();

    // state we must cleanup // CHORE: we should cleanup the rest of the state here, no?
    State.Sidebar.isOpen = null;
    State.Nav.currentViewUrl = "";
}

/**
 * Removes the browser.runtime.onMessage listener registered at startup.
 * @returns {void}
 */
export function removeBrowserListener() {
    if (!browserListener) return;
    browser.runtime.onMessage.removeListener(browserListener);
    browserListener = null;
    Logger.Lifecycle.LOG_BROWSER_REMOVED();
}

/**
 * Listens for storage changes and starts/stops the extension
 * when EXTENSION_STATUS or ACTIVITY_STATUS changes.
 * @returns {void}
 */
export function setupLocalStorageListener() {
    browser.storage.onChanged.addListener(async (changes, area) => {
        if (area !== "local") return;

        const activityKey = `ACTIVITY_STATUS_${State.Session.email}`;

        // Only react to changes relevant to this user's activity or the global extension toggle
        if (!(activityKey in changes) && !("EXTENSION_STATUS" in changes))
            return;

        const {
            EXTENSION_STATUS: extensionStatus = true,
            [activityKey]: activityStatus,
        } = await browser.storage.local.get(["EXTENSION_STATUS", activityKey]);

        Logger.Lifecycle.LOG_STATUS_CHANGE({ extensionStatus, activityStatus });

        const isRunning =
            State.Observers.appActive || State.Observers.globalActive;
        const shouldRun = !activityStatus && extensionStatus;

        // This makes toggling Extension not call redundant cleanupExtension()
        if (isRunning && !shouldRun) {
            cleanupExtension();
        } else if (!isRunning && shouldRun) {
            startExtension();
        }
    });
}

/**
 * Returns the current extension enabled status from storage.
 * EXTENSION_STATUS is global (not email-scoped) — one toggle applies across all accounts.
 * @returns {Promise<boolean>}
 */
export async function extensionStatus() {
    const storage = await browser.storage.local.get({ EXTENSION_STATUS: true });
    return storage.EXTENSION_STATUS;
}

/**
 * Checks for a pending purge request and executes it if found.
 * Resets the flag after purging so the listener doesn't re-trigger.
 * @returns {Promise<void>}
 */
async function checkAndPurge() {
    const { GLH_PURGE_REQUESTED } = await browser.storage.local.get(
        "GLH_PURGE_REQUESTED",
    );
    if (!GLH_PURGE_REQUESTED) return;
    const didPurge = await Db.purgeAll();
    await browser.storage.local.remove("GLH_PURGE_REQUESTED");

    // IDB transaction serialization ensures only one tab finds data to delete.
    // The others return false here and skip broadcasting.
    if (!didPurge) return;

    const currentUrl = State.Nav.currentViewUrl;

    // Notify other tabs — BroadcastChannel does not echo to sender
    Events.broadcast(Events.Mode.BROADCAST_SYNC_HISTORY, {
        deletedUrl: currentUrl,
    });

    // Drive the current tab directly
    Events.dispatch(Events.Type.APP_DB_PURGE, { deletedUrl: currentUrl });
}

/**
 * Performs an initial purge check, then listens for future purge requests from the popup.
 * Registered unconditionally at bootstrap — purge should work regardless of extension state.
 * @returns {Promise<void>}
 */
export async function setupPurgeListener() {
    await checkAndPurge();

    browser.storage.onChanged.addListener(async (changes, area) => {
        if (area !== "local") return;
        if (!changes.GLH_PURGE_REQUESTED?.newValue) return;
        await checkAndPurge();
    });
}

/**
 * Returns the current activity status.
 * @returns {Promise<boolean>} - true if Activity is ON (no nagBox), false if OFF (nagBox found)
 */
export async function activityStatus() {
    await Utils.waitForElement(Find.activityAnchor);

    // CHORE: we should really be using strings for this. It's too confusing to track bools with OFF/ON

    // if we find nagBox -> activity OFF (false), otherwise activity ON (true)
    return !Find.nagBox();
}
