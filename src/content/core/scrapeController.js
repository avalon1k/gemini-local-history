/* core/scrapeController.js */
import * as Utils from "content/core/utils.js";
import * as Events from "content/core/customEvents.js";
import * as Selectors from "content/core/selectors.js";
import * as RelativeFind from "content/dom/relativeFinder.js";

/** @type {number} */
let currentDebounceMs = 800;

/** @type {HTMLElement | null} */
let liveTurnContainer = null;

/** @type {string} */
let liveTurnUrl = "";

let timer = null;

/**
 * Dispatches the DOM_TURN_COMPLETED event with the current turn container and URL.
 * @returns {void}
 */
function handleTurnCompleted() {
    if (!liveTurnContainer) return;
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
 * Initialize the scrape controller with a debounce duration.
 * @param {number} [debounceMs=800] - Quiet time before triggering event.
 * @returns {void}
 */
export function init(debounceMs = 800) {
    currentDebounceMs = debounceMs;
    liveTurnContainer = null;
    liveTurnUrl = "";

    if (timer) {
        timer.cancel();
    }

    timer = Utils.createTimer(currentDebounceMs, handleTurnCompleted);
}

/**
 * Handle DOM mutations inside the live chat view.
 * @param {HTMLElement} el - Mutated element.
 * @param {HTMLElement} liveView - The overall live view element.
 * @returns {void}
 */
export function handleMutation(el, liveView) {
    const newestTurn = RelativeFind.newestTurnContainer(liveView);
    if (!newestTurn) return;

    // Only respond to mutations within the newest turn
    const isNewest =
        el.closest(Selectors.Gemini.CHAT_STAGE_TURN_CONTAINER) === newestTurn;
    if (!isNewest) return;

    // Guard: Only start/restart the timer if the newest turn is fully initialized with both query and response (ignores Greeting/"New Chat")
    const components = RelativeFind.turnComponents(newestTurn);
    if (!components.userQuery || !components.modelResponse) return;

    // If we're already observing this turn, simply restart the timer
    if (liveTurnContainer === newestTurn) {
        timer?.start(currentDebounceMs);
        return;
    }

    // A brand new turn has started, initialize tracking
    liveTurnContainer = newestTurn;
    liveTurnUrl = window.location.href;
    timer?.start(currentDebounceMs);
}

/**
 * Tear down the scrape controller and reset state.
 * @returns {void}
 */
export function destroy() {
    timer?.cancel();
    liveTurnContainer = null;
    liveTurnUrl = "";
}
