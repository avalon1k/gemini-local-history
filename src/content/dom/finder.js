/* finder.js */
import * as Selectors from "content/core/selectors.js";

/**
 * Finds the main chat container and its internal scroller.
 * @returns {{ chatHistory: HTMLElement, infiniteScroller: HTMLElement } | null}
 */
export function chatStage() {
    const chatHistory = document.querySelector(
        Selectors.Gemini.CHAT_STAGE_HISTORY,
    );
    if (!(chatHistory instanceof HTMLElement)) return null;

    const infiniteScroller = chatHistory.querySelector(
        Selectors.Gemini.CHAT_STAGE_SCROLLER,
    );
    if (!(infiniteScroller instanceof HTMLElement)) return null;

    return { chatHistory, infiniteScroller };
}

/**
 * Finds the native Gemini sidebar scroller.
 * Guards until either convList or nagBox is present (needed for sidebar init).
 * @returns {HTMLElement | null}
 */
export function sidebarScroller() {
    const scroller = document.querySelector(Selectors.Gemini.SIDEBAR_SCROLLER);
    if (!(scroller instanceof HTMLElement)) return null;

    const convList = scroller.querySelector(
        Selectors.Gemini.SIDEBAR_CONVERSATION_LIST,
    );
    if (convList || nagBox()) return scroller;
    return null;
}

/**
 * Finds the global overlay container used for dialogs and menus.
 * @returns {HTMLElement | null}
 */
export function overlayContainer() {
    const container = document.querySelector(
        Selectors.Gemini.OVERLAY_CONTAINER,
    );
    if (!(container instanceof HTMLElement)) return null;
    return container;
}

/**
 * Finds the email from the profile picture <a> tag's aria-label.
 * @returns {string | null}
 */
export function email() {
    const profilePic = document.querySelector(Selectors.Gemini.GOOGLE_ACCOUNT);
    if (!(profilePic instanceof HTMLElement)) return null;

    const label = profilePic.getAttribute("aria-label");
    if (!label) return null;

    // Regex to capture content inside the first set of parentheses
    const match = label.match(/\(([^)]+)\)/);

    // match[1] is just the captured group: "user@gmail.com"
    return match ? match[1] : null;
}

/**
 * Finds the "Activity is Off" nag box in the sidebar.
 * @returns {HTMLElement | null}
 */
export function nagBox() {
    const el = document.querySelector(Selectors.Gemini.SIDEBAR_NAG_BOX);
    return el instanceof HTMLElement ? el : null;
}

/**
 * Finds the .chat-history element inside the sidebar scroller.
 * Used as the stable anchor for the activity observer.
 * Guards until nagBox or convList is present.
 * @returns {HTMLElement | null}
 */
export function activityAnchor() {
    const el = document.querySelector(Selectors.Gemini.ACTIVITY_CHAT_HISTORY);
    if (!(el instanceof HTMLElement)) return null;

    const convList = el.querySelector(
        Selectors.Gemini.SIDEBAR_CONVERSATION_LIST,
    );
    if (nagBox() || convList) return el;
    return null;
}

/**
 * Finds the native search window container on the search page.
 * @returns {HTMLElement | null}
 */
export function searchWindowContainer() {
    const el = document.querySelector(Selectors.Gemini.SEARCH_WINDOW_CONTAINER);
    return el instanceof HTMLElement ? el : null;
}

/**
 * Finds the bard-sidenav-content element.
 * Used by viewStyles.js to toggle flicker shielding.
 * @returns {HTMLElement | null}
 */
export function chatSidenavContent() {
    const el = document.querySelector(
        Selectors.Gemini.CHAT_STAGE_SIDENAV_CONTENT,
    );
    return el instanceof HTMLElement ? el : null;
}

/**
 * Finds the live view zero state container
 * This is used to determine when "Videos" is clicked from sidebar as there is no /videos route.
 * Google just resets to /app with a "Create videos" card in the live view.
 * @returns {HTMLElement | null}
 */
export function videoAnchor() {
    const el = document.querySelector(Selectors.Gemini.CHAT_STAGE_VIDEO_ANCHOR);
    return el instanceof HTMLElement ? el : null;
}