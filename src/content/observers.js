/* observers.js */
import * as Find from "content/dom/finder.js";
import * as Detect from "content/dom/detector.js";
import * as Utils from "content/core/utils.js";
import { ScrapeController } from "content/core/scrapeController.js";
import { StyleController } from "content/core/styleController.js";
import { initSidebar } from "content/modules/sidebar.js";
import { initViews } from "content/modules/views.js";
import { initScrapeTurn } from "content/modules/scrapeTurn.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

/**
 * Initializes observers for the Chat Stage (Scraping, Views, Turns).
 * Only intended to run on /app routes.
 *
 * NOTE: Callers are responsible for guarding against duplicate calls
 * (check State.Observers.appActive before invoking).
 * router.js::handleNavigation() and lifecycle.js::startExtension() do this.
 *
 * @returns {void}
 */
export function initAppObservers() {
    State.Observers.appActive = true;

    // 1. Views
    Utils.waitForElement(Find.chatStage).then(({ promise, stop }) => {
        State.Observers.appCleanup.push(stop);

        promise.then(({ chatHistory, infiniteScroller }) => {
            const liveView = initViews(chatHistory, infiniteScroller);
            if (!liveView) {
                Logger.Observers.ERR_NO_LIVE_VIEW();
                return;
            }
            initScrapeTurn(); // TODO: this should be called in lifecycle.js as it does not depend on an element

            State.Scrape.controller = new ScrapeController(800);

            const observer = Utils.watchElement(liveView, {
                onAttribute: (el) =>
                    State.Scrape.controller?.handleMutation(el, liveView),
                onAdded: (el) =>
                    State.Scrape.controller?.handleMutation(el, liveView),
                config: {
                    attributes: true,
                    childList: true,
                    subtree: true,
                },
            });
            Logger.Observers.LOG_VIEWS();
            State.Observers.appCleanup.push(observer);
        });
    });
}

/**
 * Initializes observers for persistent UI components (Sidebar, Overlays).
 * These run on ALL Gemini routes where the elements exist.
 *
 * NOTE: Callers are responsible for guarding against duplicate calls
 * (check State.Observers.globalActive before invoking).
 * lifecycle.js::startExtension() does this.
 *
 * @returns {void}
 */
export function initGlobalObservers() {
    State.Observers.globalActive = true;

    // Sidebar
    Utils.waitForElement(Find.sidebarScroller).then(({ promise, stop }) => {
        State.Observers.globalCleanup.push(stop);

        promise.then((infiniteScroller) => {
            initSidebar(infiniteScroller);

            const observer = Utils.watchElement(infiniteScroller, {
                onAttribute: Detect.sidebarToggle,
                config: {
                    attributes: true,
                    childList: false,
                    subtree: false,
                    attributeFilter: ["class"],
                },
            });
            State.Observers.globalCleanup.push(observer);
            Logger.Observers.LOG_SIDEBAR();
        });
    });

    // Style scraping — persistent until extension is disabled or activity turns ON.
    // No waitForElement() needed — document.head always exists.
    // processedSheets resets per chat; knownHashes persists for the session.
    State.Scrape.styleController = new StyleController();

    const observer = Utils.watchElement(document.head, {
        onAdded: (el) => State.Scrape.styleController.handleNode(el),
        config: {
            childList: true,
            attributes: false,
            subtree: false,
        },
    });
    State.Observers.globalCleanup.push(observer);
    State.Scrape.styleController.init();
}

/**
 * NOTE: This observer runs 24/7 to detect activity status changes.
 * It is intentionally never cleaned up.
 *
 * @returns {Promise<boolean>} - true = Activity ON, false = Activity OFF
 */
export async function initActivityObserver() {
    // WARN: Google is changing this (A/B testing currently).
    // On one of my accounts, there is an overlay on "Activity" button click instead a redirect link
    // My existing code might still handle it though. I still saw nagBox in the sidebar.
    //
    // UPDATE: on subsequent clicks, it actually does redirect me. I'm so confused.
    //
    // TODO: this is also broken. ON -> OFF did not automatically start extension
    return await Utils.waitForElement(Find.activityAnchor).then(
        async ({ promise }) => {
            return promise.then((anchor) => {
                Utils.watchElement(anchor, {
                    onAdded: Detect.activityStatus,
                    onRemoved: Detect.activityStatus,
                    config: {
                        attributes: false,
                        childList: true,
                        subtree: false, // nagBox is a direct child of activityAnchor
                    },
                });
                Logger.Observers.LOG_ACTIVITY();
                // inverted because no nagBox -> Activity ON
                return !Boolean(Find.nagBox());
            });
        },
    );
}

/**
 * Tears down app observers and resets related state.
 * @returns {void}
 */
export function cleanupAppObservers() {
    Logger.Observers.LOG_CLEANUP_APP();
    if (State.Scrape.controller) {
        State.Scrape.controller.flush();
        State.Scrape.controller = null;
    }
    State.Observers.appCleanup.forEach((stop) => stop());
    State.Observers.appCleanup = [];
    State.Observers.appActive = false;
}

/**
 * Tears down global observers (Sidebar, Overlays) and resets related state.
 * @returns {void}
 */
export function cleanupGlobalObservers() {
    Logger.Observers.LOG_CLEANUP_GLOBAL();
    State.Observers.globalCleanup.forEach((stop) => stop());
    State.Observers.globalCleanup = [];
    State.Observers.globalActive = false;
}
