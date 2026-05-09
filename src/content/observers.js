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
 * Initializes all observers required for app functionality
 * @returns {Promise<void>}
 */
export async function initObservers() {
    // 1. Chat Stage
    Utils.waitForElement(Find.chatStage).then(({ promise, stop }) => {
        State.cleanup.push(stop);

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
            State.cleanup.push(observer);
        });
    });
    // 2. Sidebar
    Utils.waitForElement(Find.sidebarScroller).then(({ promise, stop }) => {
        State.cleanup.push(stop);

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
            State.cleanup.push(observer);
        });
    });
    // 3. New Chat dialog
    Utils.waitForElement(Find.overlayContainer, 1000).then(
        ({ promise, stop }) => {
            State.cleanup.push(stop);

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
                State.cleanup.push(observer);
            });
        },
    );
}

/**
 * Tears down all active polling and observers.
 * @returns {void}
 */
export function cleanupObservers() {
    console.log("Gemini Local History: Tearing down app observers.");
    State.cleanup.forEach((stop) => stop());
    State.cleanup = [];
    State.previousClickedUrl = null;
}
