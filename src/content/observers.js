/* observers.js */
import * as Find from "content/dom/finder.js";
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
            initScrapeTurn(); // listens for responseCompletion
            Utils.watchElement(liveView, {
                onAdded: Detect.responseCompletion, // dispatches responseCompletion
                config: {
                    attributes: false,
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
                attributeFilter: ["class"], // "disable-scroll"
            },
            msg: "Gemini Local History: Sidebar Observer Initialized",
        });
    });
    // New Chat dialog
    Utils.waitForElement(Find.overlayContainer, 1000).then(
        /* NOTE: Interesting. So you actually have to hover over the sidebar expand btn
         * for the overlayContainer to be added to the DOM. So I need to do more work, or just deal with it.
         * It's fine how it is, it's just slightly inefficient. */
        (overlayContainer) => {
            initNewChat();
            Utils.watchElement(overlayContainer, {
                // has to be a function because we need to pass overlayContainer
                onAdded: () => Detect.newChatDialogFound(overlayContainer),
                config: {
                    attributes: false,
                    childList: true,
                    subtree: true,
                },
                msg: "Gemini Local History: New Chat Observer Initialized",
            });
        },
    );
    // model-response completion finish (codeblock fix)
    Events.listen(
        Events.Type.DOM_TURN_COMPLETED_SIGNAL,
        (/** @type {CustomEvent} */ { detail }) => {
            const turnContainer = detail;
            console.log(`turnContainer: ${turnContainer}`);
            if (!(turnContainer instanceof HTMLElement)) return;

            const msg =
                "Gemini Local History: DOM_TURN_COMPLETED Event Dispatched";

            let done = false;
            const finish = () => {
                if (done) return;
                done = true;

                quietTimer?.cancel();
                clearTimeout(absoluteTimer);
                cleanupObserver();

                Events.dispatch(
                    Events.Type.DOM_TURN_COMPLETED,
                    turnContainer,
                    msg,
                );
            };

            /* NOTE:
             * both of these are not the issue I don't think. Because it's still happening.
             * codeblocks are sometimes not getting their styles scraped.
             */
            const quietMs = 2000; // 1500 was too short
            const absoluteMs = 3000;

            const absoluteTimer = setTimeout(finish, absoluteMs);
            let quietTimer = null;

            function startQuietTimer() {
                if (!quietTimer) {
                    quietTimer = Utils.createTimer(quietMs, finish);
                } else {
                    quietTimer.restart(quietMs);
                }
            }

            const cleanupObserver = Utils.watchElement(turnContainer, {
                onAdded: startQuietTimer,
                onAttribute: startQuietTimer,
                config: {
                    attributes: true,
                    childList: true,
                    subtree: true,
                },
            });
        },
    );
}
