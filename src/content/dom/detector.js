/* detector.js */
import * as RelativeFind from "content/dom/relativeFinder.js";
import * as Events from "content/core/customEvents.js";
import * as Selectors from "content/core/selectors.js";
import * as Utils from "content/core/utils.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

/**
 * Detects <model-response> completion via the bardAvatarCompletion() as a signal.
 * Uses a Set (processedTurns) to avoid dupe entries in the DB.
 * @param {HTMLElement} liveView
 * @returns {void}
 */
export function responseCompletion(liveView) {
    const turns = liveView.querySelectorAll(
        Selectors.Gemini.CHAT_STAGE_TURN_CONTAINER,
    );
    const turnContainer = turns[turns.length - 1];

    if (!(turnContainer instanceof HTMLElement)) return;

    // NOTE: bardAvatar unfortunately misses some sheets. (Sources)
    // So we have to do the 1s timeout/snapshot below.
    const bardAvatar = RelativeFind.bardAvatarCompletion(turnContainer);
    if (!bardAvatar) return;

    if (State.Scrape.processedTurns.has(turnContainer)) return;
    State.Scrape.processedTurns.add(turnContainer);

    Logger.ScrapeTurn.LOG_BARD_COMPLETION(turnContainer);

    // 📸 THE SNAPSHOT (0ms)
    // We capture these immediately because the user might navigate away
    // during the 1s wait-for-styles-hydration delay.
    const urlAtCompletion = window.location.href;
    const turnSnapshot = turnContainer.cloneNode(true);

    const msg = "Gemini Local History: DOM_TURN_COMPLETED Event Dispatched";

    // NOTE: this is a poor man's solution. But it is very reliable in testing.
    // What I need is a perfect signal. I don't think it exists though.
    setTimeout(
        () =>
            Events.dispatch(
                Events.Type.DOM_TURN_COMPLETED,
                // NOTE: this is working perfectly. I believe the snapshot is the issue.
                {
                    turnSnapshot,
                    urlAtCompletion,
                },
                msg,
            ),
        1000,
    );
}

/**
 * Detects sidebar open/close via class changes on the infiniteScroller.
 * @param {HTMLElement} infiniteScroller
 * @returns {void}
 */
export function sidebarToggle(infiniteScroller) {
    // Defensive: this is really not necessary because of the animation time -> impossible to trigger that fast
    const isOpen = RelativeFind.isSidebarOpen(infiniteScroller);

    if (State.Sidebar.isOpen === isOpen) return;
    State.Sidebar.isOpen = isOpen;

    const event = isOpen
        ? Events.Type.DOM_SIDEBAR_OPENED
        : Events.Type.DOM_SIDEBAR_CLOSED;

    const msg = `Gemini Local History: ${event} Event Dispatched`;
    Events.dispatch(event, { infiniteScroller }, msg);
}

/**
 * Detects activity status changes via nagBox insertion/removal in .chat-history.
 * Called for both onAdded and onRemoved by the activity observer.
 *
 * NOTE: node.isConnected is reliable here because MutationObserver callbacks fire
 * *after* the mutation is applied. A removed node is already detached (false),
 * an added node is already attached (true).
 *
 * @param {HTMLElement} node
 * @returns {Promise<void>}
 */
export async function activityStatus(node) {
    if (State.Scrape.activityStatusLock) return;

    // Guard: only react to the nag box itself, not the shim or other children
    if (!node.matches?.(Selectors.Gemini.SIDEBAR_NAG_BOX)) return;

    State.Scrape.activityStatusLock = true;

    // Removed → activity ON (true); Added → activity OFF (false)
    const currentStatus = !node.isConnected;

    // Purge stale hidden nagBoxes only on the onAdded path (fresh nagBox inserted)
    if (node.isConnected) {
        Utils.removeElementsByClass("glh-hidden-nag-box");
    }

    const storage = await browser.storage.local.get("ACTIVITY_STATUS");
    const lastKnownStatus = storage.ACTIVITY_STATUS;

    if (lastKnownStatus === currentStatus) {
        State.Scrape.activityStatusLock = false;
        return;
    }

    await browser.storage.local.set({ ACTIVITY_STATUS: currentStatus });

    State.Scrape.activityStatusLock = false;
}
