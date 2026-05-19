/* core/lifecycle.js */
import * as Utils from "content/core/utils.js";
import * as Router from "content/core/router.js";
import * as Events from "content/core/customEvents.js";
import * as Selectors from "content/core/selectors.js";
import { State } from "content/core/state.js";
import { showInputArea } from "content/dom/viewStyles.js";
import { initDB } from "content/db.js";
import { initSearch } from "content/modules/search.js";
import { Logger } from "content/core/logger.js";
import {
    cleanupAppObservers,
    cleanupGlobalObservers,
    initAppObservers,
    initGlobalObservers,
} from "content/observers.js";

/**
 * Returns the current extension enabled status from storage.
 * @returns {Promise<boolean>}
 */
export async function extensionStatus() {
    const storage = await browser.storage.local.get({ EXTENSION_STATUS: true });
    return storage.EXTENSION_STATUS;
}

/**
 * Starts the extension: opens the DB, initializes all observers,
 * and registers the browser message listener for SPA navigation.
 * @returns {Promise<void>}
 */
export async function startExtension() {
    Logger.Lifecycle.LOG_STARTING();
    try {
        await initDB();

        // Initialize /search listeners
        initSearch();

        // Always run global observers (Activity, Sidebar, Overlays)
        initGlobalObservers();

        // Initial check for /app or /search (before message listener is ready)
        if (Router.isAppUrl(window.location.href)) {
            initAppObservers();
        } else if (Router.isSearchUrl(window.location.href)) {
            Events.dispatch(Events.Type.APP_SEARCH_ROUTE, {});
        }

        /**
         * Handles browser runtime messages from background.js.
         * Routes SPA URL changes to the navigation handler.
         * @param {{ type: string, url: string }} message
         * @returns {void}
         */
        const handleBrowserMessage = (message) => {
            if (message.type === Events.Mode.BROWSER_URL_CHANGE) {
                Logger.Lifecycle.LOG_SPA_NAV(message.url);
                Router.handleNavigation(message.url);
            }
        };

        State.Lifecycle.browserListener = handleBrowserMessage;
        browser.runtime.onMessage.addListener(State.Lifecycle.browserListener);

        Logger.Lifecycle.LOG_STARTED();
    } catch (e) {
        Logger.Lifecycle.ERR_BOOTSTRAP(e);
    }
}

/**
 * Tears down all extension observers, removes injected DOM, and
 * resets the minimal state required for a clean restart.
 * @returns {void}
 */
export function cleanupExtension() {
    Logger.Lifecycle.LOG_CLEANUP();

    document
        .querySelectorAll(Selectors.Custom.ELEMENT)
        .forEach((el) => el.remove());

    Utils.unwrapElement(document.querySelector(Selectors.Custom.LIVE_VIEW));
    showInputArea();

    cleanupAppObservers();
    cleanupGlobalObservers();
    removeBrowserListener();

    // NOTE: on case:
    // - activity ON
    // - real chat opened -> activity OFF
    // I am not resetting the real DOM. So we are leaving the real chat open (stale).
    // I think that is expected behavior
    // TODO: what isn't expected, is the fact that the gemini item highlight stays,
    // but uses one of my newly inserted items that replaced it. Idk how that's possible. It survives
    //
    // UPDATE: Hmm. It didn't happen the second time.

    // state we must cleanup
    State.Sidebar.initialOpen = false;
    State.Sidebar.isOpen = null;
}

/**
 * Removes the browser.runtime.onMessage listener registered at startup.
 * @returns {void}
 */
export function removeBrowserListener() {
    if (!State.Lifecycle.browserListener) return;
    browser.runtime.onMessage.removeListener(State.Lifecycle.browserListener);
    State.Lifecycle.browserListener = null;
    Logger.Lifecycle.LOG_BROWSER_REMOVED();
}

/**
 * Listens for storage changes and starts/stops the extension
 * when EXTENSION_STATUS or ACTIVITY_STATUS changes.
 * @returns {void}
 */
export function initLocalStorageListener() {
    // TODO: need to store activity with email
    // Because currently, if you have 2 tabs open, one activity OFF and one activity ON, they will interfere with each other

    browser.storage.onChanged.addListener(async (changes, area) => {
        if (area !== "local") return;

        if (!("EXTENSION_STATUS" in changes) && !("ACTIVITY_STATUS" in changes))
            return;

        const {
            EXTENSION_STATUS: extStatus = true,
            ACTIVITY_STATUS: actStatus,
        } = await browser.storage.local.get([
            "EXTENSION_STATUS",
            "ACTIVITY_STATUS",
        ]);

        // TODO: I'm seeing this log when I don't change activityStatus or extensionStatus
        // Its only happening when I create a second tab of gemini
        // My guard in detector.js SHOULD be preventing this. Its not.

        Logger.Lifecycle.LOG_STATUS_CHANGE({ extStatus, actStatus });

        const isRunning =
            State.Observers.appActive || State.Observers.globalActive;
        const shouldRun = !actStatus && extStatus;

        // This makes toggling Extension not call redundant cleanupExtension()
        if (isRunning && !shouldRun) {
            cleanupExtension();
        } else if (!isRunning && shouldRun) {
            startExtension();
        }
        // TODO: ^^^ we are thankfully dodging this condition because its (`isRunning` && `shouldRun`)
    });
}
