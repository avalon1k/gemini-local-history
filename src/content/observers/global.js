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
    if (!scroller) return null;

    // Wait for nagBox to exist (needed for sidebar init)
    // NOTE: sidebarObserver() only fires on activity OFF, so this is safe.
    await Utils.waitForElement(Find.nagBox, 100, signal);

    if (signal.aborted) return null;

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
 * Polls isConnected up to 5 times (every 100ms) after a resize event to detect sidebar
 * scroller detachment. Reinitialises the sidebar observer when detachment is confirmed.
 *
 * Why polling instead of checking immediately:
 * 1. Angular destroys views top-to-bottom and detaches the container element asynchronously,
 *    meaning checking `!isConnected` immediately in a resize handler races with Angular and
 *    can incorrectly see the node as still connected.
 * 2. Observing specific layout containers (like `<side-navigation-v2>`) with a MutationObserver
 *    is fragile because that element may not exist on non-app routes.
 *
 * @param {HTMLElement | null} initialScroller - The initial sidebar scroller element.
 * @returns {void}
 */
export function sidebarResizeObserver(initialScroller) {
    const signal = Events.getGroupSignal("GLOBAL");
    let currentSidebarScroller = initialScroller;
    let resizeTimeoutId = null;
    let sidebarResizeLock = false;

    const handleSidebarResize = async () => {
        if (sidebarResizeLock) return;
        sidebarResizeLock = true;

        // Try up to 5 times for bad CPUs (highly defensive)
        for (let i = 0; i < 5; i++) {
            if (currentSidebarScroller?.isConnected) {
                await Utils.sleep(100);
                if (signal.aborted) break;
            } else {
                Events.cleanupGroup("SIDEBAR");

                // sidebarObserver returns null if aborted.
                // If null, subsequent resize events will be ignored until the next initGlobal()
                currentSidebarScroller = await sidebarObserver();
                break;
            }
        }

        sidebarResizeLock = false;
    };

    const resizeObserver = new ResizeObserver(() => {
        clearTimeout(resizeTimeoutId);
        resizeTimeoutId = setTimeout(handleSidebarResize, 100);
    });
    resizeObserver.observe(document.documentElement);

    // Self-contained abort cleanup
    signal.addEventListener("abort", () => {
        resizeObserver.disconnect();
        clearTimeout(resizeTimeoutId);
    });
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
