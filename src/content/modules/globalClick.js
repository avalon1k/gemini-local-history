/* modules/globalClick.js */
import * as Events from "content/core/events.js";
import * as Selectors from "content/core/selectors.js";
import * as Router from "content/core/router.js";
import * as Views from "content/modules/views.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger";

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
    Events.listenGroup(
        "GLOBAL",
        "click",
        (e) => {
            const clickedEl = /** @type {Element} */ (e.target);

            const onArchive = Views.onArchive();

            // Intercept clicks on the "New chat" button in the sidebar while in archive view to bypass Gemini's confirm dialog
            if (
                onArchive &&
                matchesOrHasParent(
                    clickedEl,
                    Selectors.Gemini.SIDEBAR_NEW_CHAT_BUTTON,
                )
            ) {
                // NOTE: this is kinda of "it's not a bug, it's a feature".
                // We manually reset to live on archive -> click "New Chat" btn
                // It's an easier way to navigate back to the live chat without having to hunt it in the sidebar.
                // The next click on "New Chat" btn fails the onArchive check, falling back to the default Gemini [Confirm] delete dialog.
                Logger.GlobalClick.LOG_CLICKED_TARGET();

                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();

                //---------------------------------------------------------------------------------
                // manual resetToLive() because we don't want to reset State.Nav.liveViewUrl (if active)
                State.Nav.currentViewUrl = window.location.href;

                Events.dispatch(Events.Type.APP_VIEW_SWITCH, {
                    mode: Events.Mode.RESET_TO_LIVE,
                    url: window.location.href,
                });
                //---------------------------------------------------------------------------------
                return;
            }

            if (
                matchesOrHasParent(
                    clickedEl,
                    `${Selectors.Gemini.GLOBAL_CLICK_VIDEOS},
            ${Selectors.Gemini.GLOBAL_CLICK_NEW_CHAT_CONFIRM},
            ${Selectors.Gemini.GLOBAL_CLICK_TEMPORARY_CHAT}`,
                )
            ) {
                Logger.GlobalClick.LOG_CLICKED_TARGET();
                Router.resetToLive();
            }
        },
        { capture: true },
    );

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
