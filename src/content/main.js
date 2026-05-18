/* main.js */
import * as Find from "content/dom/finder.js";
import * as Router from "content/core/router.js";
import * as Events from "content/core/customEvents.js";
import * as Utils from "content/core/utils";
import { State } from "content/core/state.js";
import { unHideInputArea } from "content/dom/viewStyles.js";
import { initDB } from "content/db.js";
import { initSearch } from "content/modules/search.js";
import {
    // TODO: make this into namespace
    cleanupAppObservers,
    cleanupGlobalObservers,
    initAppObservers,
    initGlobalObservers,
    initActivityObserver,
} from "content/observers.js";

// src/content/main.js
console.log("!!! MANIFEST INJECTION SUCCESSFUL !!!", `${State.instanceId}`);

// NOTE: hour 160 UPDATE: The extension SOMEHOW works basically perfectly on mobile! I haven't even tested it until now. Core functionality works.
// There are some slight style issues on the sidebar text on mobile, but it's fine. I may or may not fix it.
// Only actual issue I have noticed is that there is a back arrow button in the /search page. Our clone does not handle that. (gemini's listeners are dead) search is not a huge deal though. You can still search and click on results.

/**
 * TODO: write description for this
 *
 * @returns {Promise<void>}
 */
async function bootstrap() {
    const email = Find.email(); // this always exists at document_end
    if (!email) {
        console.error(
            "Gemini Local History: bootstrap failed - email not found.",
        );
        return;
    }
    State.email = email;

    const activityStatus = await initActivityObserver();
    console.log(
        "Gemini Local History: Activity ",
        activityStatus ? "ON" : "OFF",
    );
    await browser.storage.local.set({ ACTIVITY_STATUS: activityStatus });

    setupLocalStorageListener();

    // currently Activity ON || extension disabled -> end here
    if (activityStatus || !(await extensionStatus())) return;

    startExtension();
}

/**
 * TODO: write description for this
 *
 * @returns {Promise<void>}
 */
async function startExtension() {
    console.log("Gemini Local History: Starting extension");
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

        // TODO: make a JSDoc for this
        const handleBrowserMessage = (message) => {
            if (message.type === Events.Mode.BROWSER_URL_CHANGE) {
                console.log("SPA Navigated to:", message.url);
                Router.handleNavigation(message.url);
            }
        };

        State.browserListener = handleBrowserMessage;
        browser.runtime.onMessage.addListener(State.browserListener);

        console.log("Gemini Local History: Bootstrapped successfully.");
        //---------------------------------------------------------//
    } catch (e) {
        console.error("Gemini Local History: Bootstrap failed:", e);
    }
}

/**
 * TODO: move all cleanup functions to their own file
 *
 * @returns {void}
 */
function removeBrowserListener() {
    if (State.browserListener) {
        browser.runtime.onMessage.removeListener(State.browserListener);
        State.browserListener = null; // Clean up memory reference
        console.log("Gemini Local History: browser listener removed");
    }
}

/**
 * TODO: move this out of main.js
 *
 * @param {CustomEvent} e
 * @returns {Promise<void>}
 */
/**
 * @returns {Promise<Boolean>}
 */
async function extensionStatus() {
    const storage = await browser.storage.local.get({ EXTENSION_STATUS: true });
    return storage.EXTENSION_STATUS;
}

/**
 * TODO: really need to refactor this to a cleanup.js file
 *
 * @returns {void}
 */
function cleanupExtension() {
    console.log("Gemini Local History: Cleaning up extension");
    Utils.removeElementsByClass("glh-element");
    Utils.unwrapElement(document.querySelector("#liveView")); // safe with null
    unHideInputArea(); // safe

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

    // state we *have* to cleanup
    State.initialSidebarOpen = false;
    State.sidebarOpen = null;
}
/**
 * @returns {void}
 */
function setupLocalStorageListener() {
    browser.storage.onChanged.addListener(async (changes, area) => {
        if (area !== "local") return;

        // TODO: need to store activity with email
        // Because currently, if you have 2 tabs open, one activity OFF and one activity ON, they will interfere with each other

        if ("EXTENSION_STATUS" in changes || "ACTIVITY_STATUS" in changes) {
            const {
                EXTENSION_STATUS: extensionStatus = true,
                ACTIVITY_STATUS: activityStatus,
            } = await browser.storage.local.get([
                "EXTENSION_STATUS",
                "ACTIVITY_STATUS",
            ]);
            // TODO: I'm seeing this log when I don't change activityStatus or extensionStatus
            // Its only happening when I create a second tab of gemini
            // My guard in detector.js SHOULD be preventing this. Its not.

            console.log("Gemini Local History: Status change detected", {
                extensionStatus,
                activityStatus,
            });

            const isRunning =
                State.appObserversActive || State.globalObserversActive;
            const shouldRun = !activityStatus && extensionStatus;

            // This makes toggling Extension not call redundant cleanupExtension()
            if (isRunning && !shouldRun) {
                cleanupExtension();
            } else if (!isRunning && shouldRun) {
                startExtension();
            }
            // TODO: ^^^ we are thankfully dodging this condition because its (`isRunning` && `shouldRun`)
        }
    });
}

bootstrap();
