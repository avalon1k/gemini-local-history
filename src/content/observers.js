/* observers.js */
import * as Find from "content/dom/finder.js";
import * as RelativeFind from "content/dom/relativeFinder.js";
import * as Detect from "content/dom/detector.js";
import * as Utils from "content/core/utils.js";
import * as Events from "content/core/customEvents.js";
import { initSidebar } from "content/modules/sidebar.js";
import { initViews } from "content/modules/views.js";
import { initScrapeTurn } from "content/modules/scrapeTurn.js";
import { initNewChat } from "content/modules/newChat.js";

/**
 * Initializes all observers required for app functionality
 * @returns {Promise<void>}
 */
export async function initObservers() {
    // Chat Stage
    Utils.waitForElement(Find.chatStage).then(
        ({ chatHistory, infiniteScroller }) => {
            const liveView = initViews(chatHistory, infiniteScroller); // builds wrapper DOM
            initScrapeTurn(); // listens for DOM_TURN_COMPLETED

            Utils.watchElement(liveView, {
                onAttribute: () => Detect.responseCompletion(liveView), // dispatches DOM_TURN_COMPLETED
                config: {
                    attributes: true,
                    childList: true,
                    subtree: true,
                },
                msg: "Gemini Local History: Chat Stage Observer Initialized",
            });
        },
    );
    // Sidebar
    Utils.waitForElement(Find.sidebarScroller).then((infiniteScroller) => {
        initSidebar(infiniteScroller); // adds listeners, and does initial sidebar open check.

        Utils.watchElement(infiniteScroller, {
            onAttribute: Detect.sidebarToggle, // dispatches DOM sidebar events
            config: {
                attributes: true,
                childList: false,
                subtree: false,
                attributeFilter: ["class"], // looks for "disable-scroll"
            },
            msg: "Gemini Local History: Sidebar Observer Initialized",
        });
    });
    // New Chat dialog
    Utils.waitForElement(Find.overlayContainer, 1000).then(
        (overlayContainer) => {
            initNewChat(); // listens for DOM_NEW_CHAT_DIALOG_FOUND

            Utils.watchElement(overlayContainer, {
                // has to be a function because we need to pass overlayContainer
                onAdded: () => Detect.newChatDialogFound(overlayContainer), // dispatches DOM_NEW_CHAT_DIALOG_FOUND events
                config: {
                    attributes: false,
                    childList: true,
                    subtree: true,
                },
                msg: "Gemini Local History: New Chat Observer Initialized",
            });
        },
    );
}
