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
    if (State.appObserversActive) return;

    // 1. Chat Stage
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
                msg: "Gemini Local History: Chat Stage Observer Initialized",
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

    // 1. Sidebar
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

    // 2. New Chat dialog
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
 * Tears down app observers.
 * @returns {void}
 */
export function cleanupAppObservers() {
    console.log("Gemini Local History: Tearing down app observers.");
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
    console.log("Gemini Local History: Tearing down global observers.");
    State.globalCleanup.forEach((stop) => stop());
    State.globalCleanup = [];
    State.globalObserversActive = false;
}
