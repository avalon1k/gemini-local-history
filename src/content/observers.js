/* observers.js */
import * as Find from "content/dom/finder.js";
import * as Detect from "content/dom/detector.js";
import * as Utils from "content/core/utils.js";
import { initSidebar } from "content/modules/sidebar.js";
import { initViews } from "content/modules/views.js";
import { initScrapeTurn } from "content/modules/scrapeTurn.js";
import { initNewChat } from "content/modules/newChat.js";
import { State } from "content/core/state.js";

/**
 * Initializes observers for the Chat Stage (Scraping, Views, Turns)
 * Only intended to run on /app routes.
 * @returns {void}
 */
export function initAppObservers() {
    if (State.appObserversActive) return; // NOTE: this should be refactored out, and have caller guard

    // 1. Views
    Utils.waitForElement(Find.chatStage).then(({ promise, stop }) => {
        State.appCleanup.push(stop);

        promise.then(({ chatHistory, infiniteScroller }) => {
            const liveView = initViews(chatHistory, infiniteScroller);
            if (!liveView) {
                console.error("Gemini Local History: Live view not found");
                return;
            }
            initScrapeTurn(); // this only needs to be called once, but is safe, and here for consistency/readability.

            const observer = Utils.watchElement(liveView, {
                onAttribute: () => Detect.responseCompletion(liveView),
                config: {
                    attributes: true,
                    childList: true,
                    subtree: true,
                },
                msg: "Gemini Local History: Views Observer Initialized",
            });
            State.appCleanup.push(observer);
        });
    });

    State.appObserversActive = true;
}

/**
 * Initializes observers for persistent UI components (Sidebar, Overlays)
 * These run on ALL Gemini routes where the elements exist.
 * @returns {void}
 */
export function initGlobalObservers() {
    if (State.globalObserversActive) return;

    // 2. Sidebar
    Utils.waitForElement(Find.sidebarScroller).then(({ promise, stop }) => {
        State.globalCleanup.push(stop);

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
                msg: "Gemini Local History: Sidebar Observer Initialized",
            });
            State.globalCleanup.push(observer);
        });
    });

    // 3. New Chat dialog
    Utils.waitForElement(Find.overlayContainer, 1000).then(
        ({ promise, stop }) => {
            State.globalCleanup.push(stop);

            promise.then((overlayContainer) => {
                initNewChat();

                const observer = Utils.watchElement(overlayContainer, {
                    onAdded: () => Detect.newChatDialogFound(overlayContainer),
                    config: {
                        attributes: false,
                        childList: true,
                        subtree: true,
                    },
                    msg: "Gemini Local History: New Chat Observer Initialized",
                });
                State.globalCleanup.push(observer);
            });
        },
    );

    State.globalObserversActive = true;
}

/**
 * NOTE: this observer has to run 24/7 to detect new activity status.
 * This is the only observer that is never cleaned up.
 *
 * @returns {Promise<Boolean>} - Activity ON or OFF (false === OFF, true === ON)
 */
export async function initActivityObserver() {
    // WARN: Google is changing this (A/B testing currently).
    // On one of my accounts, there is an overlay on "Activity" button click instead a redirect link
    // My existing code might still handle it though. I still saw nagBox in the sidebar.
    //
    // UPDATE: on subsequent clicks, it actually does redirect me. I'm so confused.
    return await Utils.waitForElement(Find.activityAnchor).then(
        async ({ promise }) => {
            return promise.then((anchor) => {
                Utils.watchElement(anchor, {
                    onAdded: Detect.activityStatus,
                    onRemoved: Detect.activityStatus,
                    config: {
                        attributes: false,
                        childList: true,
                        subtree: false, // nagBox is a direct child of .chat-history
                    },
                    msg: "Gemini Local History: Activity Observer Initialized",
                });
                // inverted because no nagBox -> Activity ON
                return !Boolean(Find.nagBox());
            });
        },
    );
}

/**
 * Tears down app observers.
 * @returns {void}
 */
export function cleanupAppObservers() {
    console.log("Gemini Local History: Cleanup app observers.");
    State.appCleanup.forEach((stop) => stop());
    State.appCleanup = [];
    State.appObserversActive = false;
    State.previousClickedUrl = null;
}

/**
 * Tears down global observers (Sidebar, Overlays).
 * @returns {void}
 */
export function cleanupGlobalObservers() {
    console.log("Gemini Local History: Cleanup global observers.");
    State.globalCleanup.forEach((stop) => stop());
    State.globalCleanup = [];
    State.globalObserversActive = false;
}
