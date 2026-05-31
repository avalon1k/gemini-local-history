/* modules/globalClick.js */
import * as Events from "content/core/events.js";
import * as Selectors from "content/core/selectors.js";
import * as Router from "content/core/router.js";
import { Logger } from "content/core/logger";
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
        const clickedEl = /** @type {Element} */ (e.target);
        const onApp = State.Nav.liveViewUrl || window.location.href;
        const onArchive = State.Nav.currentViewUrl.includes("/app") && State.Nav.currentViewUrl !== onApp;

        // Intercept clicks on the "New chat" button in the sidebar while in archive view to bypass Gemini's confirm dialog
        if (onArchive &&
            matchesOrHasParent(clickedEl, Selectors.Gemini.SIDEBAR_NEW_CHAT_BUTTON)) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            Router.resetToLive();
            return;
        }

        if (matchesOrHasParent(
            clickedEl,
            `${Selectors.Gemini.GLOBAL_CLICK_VIDEOS},
            ${Selectors.Gemini.GLOBAL_CLICK_NEW_CHAT_CONFIRM},
            ${Selectors.Gemini.GLOBAL_CLICK_TEMPORARY_CHAT}`
        )) {
            Logger.GlobalClick.LOG_CLICKED_TARGET();
            Router.resetToLive();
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