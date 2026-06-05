/* observers/global.js */
import * as Events from "content/core/events.js";
import * as Find from "content/dom/finder.js";
import * as Detect from "content/dom/detector.js";
import * as Utils from "content/core/utils.js";
import { Logger } from "content/core/logger.js";
import { initSidebar } from "content/modules/sidebar.js";
import {
    initStyleScraper,
    handleStyle,
    handleStyleRemoved,
} from "content/scrapers/styleScraper.js";

/**
 * Self-contained sidebar observer.
 * @returns {Promise<HTMLElement | null>}
 */
export async function sidebarObserver() {
    const signal = Events.getGroupSignal("SIDEBAR");

    const scroller = await Utils.waitForElement(
        Find.sidebarScroller,
        100,
        signal,
    );
    if (!scroller) {
        Logger.Debug(`global.js::sidebarObserver / aborting due to scroller`);
        return null;
    }

    // Wait for nagBox to exist (needed for sidebar init)
    // NOTE: sidebarObserver() only fires on activity OFF, so this is safe.
    await Utils.waitForElement(Find.nagBox, 100, signal);

    if (signal.aborted) {
        Logger.Debug(`global.js::sidebarObserver / aborting due to nagBox`);
        return null;
    }

    initSidebar(scroller);

    const stopObserver = Utils.watchElement(scroller, {
        onAttribute: Detect.sidebarMutation,
        config: {
            attributes: true,
            attributeFilter: ["class"],
        },
    });
    signal.addEventListener("abort", stopObserver);

    Logger.Observers.LOG_SIDEBAR();
    return scroller;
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
        onRemoved: handleStyleRemoved,
        config: {
            childList: true,
        },
    });
    signal.addEventListener("abort", stopObserver);

    Logger.Observers.LOG_STYLE();
}

// TODO: we will have to restore the old overlay observer
// so we can detect and delete the nag popup from scrolling in the sidebar
//  ["Couldn’t load pinned chats. Try reloading this page."]
