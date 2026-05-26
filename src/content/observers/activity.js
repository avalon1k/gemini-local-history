/* observers/activity.js */
import * as Find from "content/dom/finder.js";
import * as Detect from "content/dom/detector.js";
import * as Utils from "content/core/utils.js";
import { Logger } from "content/core/logger.js";

/**
 * This observer runs 24/7 to detect activity status changes and is intentionally never cleaned up.
 * WARN: Google is changing this (A/B testing currently).
 * TODO: this is also broken. ON -> OFF did not automatically start extension
 *
 * @returns {Promise<void>} - true = Activity ON, false = Activity OFF
 */
export async function nagBoxObserver() {
    const anchor = await Utils.waitForElement(Find.activityAnchor);
    if (!anchor) return;

    Utils.watchElement(anchor, {
        onAdded: Detect.nagBoxMutation,
        onRemoved: Detect.nagBoxMutation,
        config: {
            attributes: false,
            childList: true,
            subtree: false, // nagBox is a direct child of activityAnchor
        },
    });

    Logger.Observers.LOG_ACTIVITY();
}
