/* modules/globalClick.js */
import * as Events from "content/core/events.js";
import { Logger } from "content/core/logger";
import * as Selectors from "content/core/selectors.js";
import { State } from "content/core/state.js";

/**
 * ONLY NEEDED FOR /app -> /app ACTIONS THAT BYPASS THE SPA ROUTER.
 * 
 * Attaches a global click listener on `window` to capture clicks
 * on elements that refresh the state of the page, but do not trigger route changes. 
 * (e.g. "Videos" and "New Chat" buttons in the sidebar).
 * 
 * These changes are impossible to detect using SPA route handling alone
 * (e.g. /app -> /app).
 * @returns {void}
 */
export function setupListeners() {
    Events.listenGroup("GLOBAL", "click", (e) => {
        const target = /** @type {Element} */ (e.target);

        if (matchesOrHasParent(target, `${Selectors.Gemini.GLOBAL_CLICK_VIDEOS}, ${Selectors.Gemini.OVERLAY_NEW_CHAT_DIALOG_CONFIRM_BUTTON}`)) {
            Logger.GlobalClick.LOG_CLICKED_TARGET();
            resetToLive();
        }
    }, { capture: true });

    Logger.GlobalClick.LOG_INITIALIZED();
}

/**
 * Checks if an element matches a selector, or has any parent that matches the selector.
 * @param {Element} element
 * @param {string} selector
 * @returns {boolean}
 */
function matchesOrHasParent(element, selector) {
    return element.matches(selector) || element.closest(selector) !== null;
}

/**
 * Resets relevant internal state, and dispatches an event to signal
 * that the /app DOM needs to be re-initialized.
 * @returns {void}
 */
function resetToLive() {
    const url = window.location.href;

    // Reset navigation state
    State.Nav.liveViewUrl = "";
    State.Nav.currentViewUrl = url;

    Events.dispatch(Events.Type.APP_ROUTE_EXIT, {});
    Events.dispatch(Events.Type.APP_VIEW_SWITCH, {
        mode: Events.Mode.RESET_TO_LIVE,
        url,
    });
}