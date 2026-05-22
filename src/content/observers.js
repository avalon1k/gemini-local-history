/* observers.js */
import * as Find from "content/dom/finder.js";
import * as Detect from "content/dom/detector.js";
import * as Utils from "content/core/utils.js";
import * as ScrapeController from "content/core/scrapeController.js";
import { Logger } from "content/core/logger.js";
import { State } from "content/core/state.js";
import { StyleController } from "content/core/styleController.js";
import { initSidebar } from "content/modules/sidebar.js";
import { initViews } from "content/modules/views.js";
import { initScrapeTurn } from "content/modules/scrapeTurn.js";
import { initNewChat } from "content/modules/newChat.js";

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
    console.log("initAppObservers()");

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

            ScrapeController.init(800);

            const observer = Utils.watchElement(liveView, {
                onAttribute: (el) =>
                    ScrapeController.handleMutation(el, liveView),
                onAdded: (el) => ScrapeController.handleMutation(el, liveView),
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

    // 3. New Chat dialog overlay observer
    Utils.waitForElement(Find.overlayContainer, 1000).then(
        ({ promise, stop }) => {
            State.Observers.globalCleanup.push(stop);

            promise.then((overlayContainer) => {
                initNewChat();

                const observer = Utils.watchElement(overlayContainer, {
                    onAdded: () => Detect.newChatDialogFound(overlayContainer),
                    config: {
                        childList: true,
                        attributes: false,
                        subtree: true, // subtree is necessary because the [New Chat] confirm btn we want doesn't exist at the exact time that the child element is added (race)
                    },
                });
                State.Observers.globalCleanup.push(observer);
            });
        },
    );
}

/**
 * NOTE: This observer runs 24/7 to detect activity status changes.
 * It is intentionally never cleaned up.
 * WARN: Google is changing this (A/B testing currently).
 * TODO: this is also broken. ON -> OFF did not automatically start extension
 *
 * @returns {Promise<boolean>} - true = Activity ON, false = Activity OFF
 */
export async function initActivityObserver() {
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
    ScrapeController.destroy();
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
