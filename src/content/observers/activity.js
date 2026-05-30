/* observers/activity.js */
import * as Find from "content/dom/finder.js";
import * as Detect from "content/dom/detector.js";
import * as Utils from "content/core/utils.js";
import { Logger } from "content/core/logger.js";

/**
 * TODO:
 * This is sending unnecessary "Status change detected" events whenever I collapse/expand
 * "Local Notebooks" or "Local History" <expandable-sections>.
 * I think google pushed a new DOM update. We have guards in place, so nothing happens, but still.
 * 
 * 
 * This observer runs 24/7 to detect activity status changes and is intentionally never cleaned up.
 * WARN: Google is changing this (A/B testing currently).
 *
 * NOTE: this watches the same <infinite-scroller> element as sidebarObserver(),
 * but we need this one to never cleanup.
 * @returns {Promise<void>} - true = Activity ON, false = Activity OFF
 */
export async function activityObserver() {
    const scroller = await Utils.waitForElement(Find.sidebarScroller);
    if (!scroller) return;

    Utils.watchElement(scroller, {
        onAdded: Detect.activityMutation,
        onRemoved: Detect.activityMutation,
        config: {
            childList: true,
        },
    });

    Logger.Observers.LOG_ACTIVITY();
}
