/* core/scrapeController.js */
import * as Utils from "content/core/utils.js";
import * as Events from "content/core/customEvents.js";
import * as Selectors from "content/core/selectors.js";
import * as RelativeFind from "content/dom/relativeFinder.js";

/**
 * Controller for managing turn scraping timers and synchronization.
 */
export class ScrapeController {
    /**
     * @param {number} [debounceMs=800] - Quiet time before triggering event.
     */
    constructor(debounceMs = 800) {
        this.debounceMs = debounceMs;
        /** @type {HTMLElement | null} */
        this.liveTurnContainer = null;
        /** @type {string} */
        this.liveTurnUrl = "";

        // Initialize the timer instance
        this.timer = Utils.createTimer(this.debounceMs, () => {
            if (!this.liveTurnContainer) return;

            Events.dispatch(
                Events.Type.DOM_TURN_COMPLETED,
                {
                    url: this.liveTurnUrl,
                    turnContainer: this.liveTurnContainer,
                },
                "Gemini Local History: DOM_TURN_COMPLETED Event Dispatched (Debounced)"
            );
        });
    }

    /**
     * Handle DOM mutations inside the live chat view.
     * @param {HTMLElement} el - Mutated element.
     * @param {HTMLElement} liveView - The overall live view element.
     * @returns {void}
     */
    handleMutation(el, liveView) {
        const newestTurn = RelativeFind.newestTurnContainer(liveView);
        if (!newestTurn) return;

        // Only respond to mutations within the newest turn
        const isNewest = el.closest(Selectors.Gemini.CHAT_STAGE_TURN_CONTAINER) === newestTurn;
        if (!isNewest) return;

        // Guard: Only start/restart the timer if the newest turn is fully initialized with both query and response
        const components = RelativeFind.turnComponents(newestTurn);
        if (!components.userQuery || !components.modelResponse) return;

        // If we're already observing this turn, simply restart the timer
        if (this.liveTurnContainer === newestTurn) {
            this.timer?.start(this.debounceMs);
            return;
        }

        // A brand new turn has started, initialize tracking
        this.liveTurnContainer = newestTurn;
        this.liveTurnUrl = window.location.href;
        this.timer?.start(this.debounceMs);
    }

    /**
     * Flush any pending scrape synchronously and reset internal state.
     * @returns {void}
     */
    flush() {
        this.timer?.cancel();

        if (!this.liveTurnContainer) return;

        Events.dispatch(
            Events.Type.DOM_TURN_COMPLETED,
            {
                url: this.liveTurnUrl,
                turnContainer: this.liveTurnContainer,
            },
            "Gemini Local History: Final Scrape Flush"
        );

        this.liveTurnContainer = null;
        this.liveTurnUrl = "";
    }
}
