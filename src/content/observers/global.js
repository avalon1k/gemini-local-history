/* observers/global.js */
import * as Events from "content/core/events.js";
import * as Find from "content/dom/finder.js";
import * as Detect from "content/dom/detector.js";
import * as Utils from "content/core/utils.js";
import { Logger } from "content/core/logger.js";
import { initSidebar } from "content/modules/sidebar.js";
import { initNewChat } from "content/modules/newChat.js";
import {
    initStyleScraper,
    handleStyle,
} from "content/scrapers/styleScraper.js";

/**
 * Self-contained sidebar observer.
 * @returns {Promise<void>}
 */
export async function sidebarObserver() {
    const signal = Events.getGroupSignal("GLOBAL");

    const infiniteScroller = await Utils.waitForElement(
        Find.sidebarScroller,
        100,
        signal,
    );
    if (!infiniteScroller) return;

    initSidebar(infiniteScroller);

    const stopObserver = Utils.watchElement(infiniteScroller, {
        onAttribute: Detect.sidebarMutation,
        config: {
            attributes: true,
            attributeFilter: ["class"],
        },
    });
    signal.addEventListener("abort", stopObserver);

    Logger.Observers.LOG_SIDEBAR();
}

/**
 * Self-contained style scraper observer.
 * @returns {void}
 */
export function styleObserver() {
    const signal = Events.getGroupSignal("GLOBAL");

    initStyleScraper();

    const stopObserver = Utils.watchElement(document.head, {
        onAdded: handleStyle,
        config: {
            childList: true,
        },
    });
    signal.addEventListener("abort", stopObserver);

    Logger.Observers.LOG_STYLE();
}

/**
 * Self-contained overlay observer for dialogs like New Chat.
 * @returns {Promise<void>}
 */
export async function overlayObserver() {
    const signal = Events.getGroupSignal("GLOBAL");

    const overlayContainer = await Utils.waitForElement(
        Find.overlayContainer,
        1000,
        signal,
    );
    if (!overlayContainer) return;

    initNewChat();

    const stopObserver = Utils.watchElement(overlayContainer, {
        onAdded: () => Detect.overlayMutation(overlayContainer),
        config: {
            childList: true,
            subtree: true, // subtree is necessary due to rendering race condition
        },
    });
    signal.addEventListener("abort", stopObserver);

    Logger.Observers.LOG_OVERLAY();
}
