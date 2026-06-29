/* detector.js */
import * as RelativeFind from "content/dom/relativeFinder.js";
import * as Events from "content/core/events.js";
import * as Selectors from "content/core/selectors.js";
import * as Utils from "content/core/utils.js";
import * as Find from "content/dom/finder.js";
import { State } from "content/core/state.js";

/** @type {boolean} */
let activityStatusLock = false;

/**
 * Detects sidebar open/close via class changes on the infiniteScroller.
 * @param {HTMLElement} infiniteScroller
 * @returns {void}
 */
export function sidebarMutation(infiniteScroller) {
    // Ignore mutations until we check initial value in sidebar.js::initSidebar()
    if (State.Sidebar.isOpen === null) return;

    const isOpen = RelativeFind.isSidebarOpen(infiniteScroller);

    // if what we see is what we already have -> return
    if (State.Sidebar.isOpen === isOpen) return;
    State.Sidebar.isOpen = isOpen;

    const event = isOpen
        ? Events.Type.DOM_SIDEBAR_OPENED
        : Events.Type.DOM_SIDEBAR_CLOSED;

    const msg = `Gemini Local History: ${event} Event Dispatched`;
    Events.dispatch(event, { infiniteScroller }, msg);
}

/**
 * Detects activity status changes by reading the nagBox state on any sidebar scroller mutation.
 *
 * Previously relied on .chat-history being added/removed from the scroller, but Gemini changed
 * this — .chat-history now stays in the DOM and is toggled via CSS/attributes instead.
 * We use Find.nagBox() as ground truth on any mutation and compare against the stored value.
 * The lock + value-equality guard make it safe to call on every sidebar child mutation.
 *
 * @returns {Promise<void>}
 */
export async function activityMutation() {
    if (activityStatusLock) return;
    activityStatusLock = true;

    const currentStatus = !Find.nagBox(); // true = activity ON, false = activity OFF

    // Optional: Fully clean up sidebar elements when activity goes OFF -> ON
    // (gemini removes all infinite-scroller > .chat-history already for us)
    if (currentStatus) {
        Utils.removeElementsByClass("glh-cleanup-sidebar");
    }

    const activityKey = `ACTIVITY_STATUS_${State.Session.email}`;
    const storage = await browser.storage.local.get(activityKey);
    const lastKnownStatus = storage[activityKey];

    if (lastKnownStatus === currentStatus) {
        activityStatusLock = false;
        return;
    }

    await browser.storage.local.set({ [activityKey]: currentStatus });

    activityStatusLock = false;
}

/**
 * Handle DOM mutations inside the live chat view.
 * Dispatches the actually-mutated turn container rather than always the newest turn, so that
 * future gemini features like:
 * - prompt editing ↩
 * - respose redo ↶
 * - turn branching
 * are routed correctly through the scraping pipeline.
 * scrapeTurn.js::scrapedTurns is the dedup layer that decides whether the scrape is a no-op.
 * @param {HTMLElement} el - Mutated element.
 * @returns {void}
 */
export function turnMutation(el) {
    const mutatedTurn = /** @type {HTMLElement | null} */ (
        el.closest(Selectors.Gemini.CHAT_STAGE_TURN_CONTAINER)
    );
    if (!mutatedTurn) return;

    // Guard: Only start/restart the timer if the turn is fully initialized with both query and response (ignores Greeting/"New Chat")
    const components = RelativeFind.turnComponents(mutatedTurn);
    if (!components.userQuery || !components.modelResponse) return;

    Events.dispatch(Events.Type.DOM_TURN_MUTATION, { mutatedTurn });
}
