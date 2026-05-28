/* scrapers/turnSignal.js */
import * as Utils from "content/core/utils.js";
import * as Events from "content/core/events.js";


/**
 * TODO: this is failing on the race condition case:
 * - navigate away before the styles have been scraped.
 * 
 * The archive shows up as fully unstyled.
 * 
 * The `currentDebounceMs` is supposed to prevent this,
 * This only happens if you are unlucky and navigate away when first timer ends,
 * but hydrated styles have not been scraped.
 * 
 * I'm not sure how or if it's even possible to fix this...
 */


/** @type {number} */
let currentDebounceMs = 800;

/** @type {HTMLElement | null} */
let liveTurnContainer = null;

/** @type {string} */
let liveTurnUrl = "";

let timer = null;

/**
 * Initialize the scrape controller with a debounce duration.
 * @param {number} [debounceMs=800] - Quiet time before triggering event.
 * @returns {void}
 */
export function initTurnSignal(debounceMs = 800) {
    currentDebounceMs = debounceMs;
    liveTurnContainer = null;
    liveTurnUrl = "";

    // Defensive
    if (timer) {
        timer.cancel();
    }

    timer = Utils.createTimer(currentDebounceMs, handleTurnCompleted);

    Events.listenGroup("APP", Events.Type.DOM_TURN_MUTATION, (/** @type {CustomEvent}*/ { detail }) => {
        const { newestTurn } = detail;

        // If we're already observing this turn, simply restart the timer
        if (liveTurnContainer === newestTurn) {
            timer?.start(currentDebounceMs);
            return;
        }

        // A brand new turn has started, initialize tracking
        liveTurnContainer = newestTurn;
        liveTurnUrl = window.location.href;
        timer?.start(currentDebounceMs);
    });
}

/**
 * Dispatches the DOM_TURN_COMPLETED event with the current turn container and URL.
 * @returns {void}
 */
function handleTurnCompleted() {
    if (!liveTurnContainer) return;

    // TODO: we should probably do a Templates.GLH_PROGRESS_BAR_WRAPPER or some sort of popup here to indicate we saved the turn.
    // Because the time until settle takes a few seconds.
    // maybe we should just remove debounce for the first turn of the chat.

    Events.dispatch(
        Events.Type.DOM_TURN_COMPLETED,
        {
            url: liveTurnUrl,
            turnContainer: liveTurnContainer,
        },
        "Gemini Local History: DOM_TURN_COMPLETED Event Dispatched (Debounced)",
    );
}

/**
 * Tear down the scrape controller and reset state.
 * @returns {void}
 */
export function destroyTurnSignal() {
    timer?.cancel();
    liveTurnContainer = null;
    liveTurnUrl = "";
}
