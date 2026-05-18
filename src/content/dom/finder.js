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
 * @returns {HTMLElement | null}
 */
export function sidebarScroller() {
    const scroller = document.querySelector(Selectors.Gemini.SIDEBAR_SCROLLER);
    if (!(scroller instanceof HTMLElement)) return null;

    const convList = scroller.querySelector(
        Selectors.Gemini.SIDEBAR_CONVERSATION_LIST,
    );
    // these also need to exist at time of sidebar init
    if (convList || nagBox()) return scroller;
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
 * Finds the email from the profile picture <a> tag's aria-label
 * @returns {string | null}
 */
export function email() {
    const profilePic = document.querySelector(Selectors.Gemini.GOOGLE_ACCOUNT);
    if (!(profilePic instanceof HTMLElement)) return null;

    const label = profilePic.getAttribute("aria-label"); // Target the aria-label
    if (!label) return null;

    // Regex to capture content inside the first set of parentheses
    const match = label.match(/\(([^)]+)\)/);

    // match[1] is just the captured group: "user@gmail.com"
    return match ? match[1] : null;
}

/**
 *   NOTE: unused
 *
 * @returns {HTMLElement | null} The last .conversation-container
 */
export function turnContainer() {
    const turns = Array.from(
        document.querySelectorAll(Selectors.Gemini.CHAT_STAGE_TURN_CONTAINER),
    );
    const last = turns[turns.length - 1];

    return last instanceof HTMLElement ? last : null;
}

/**
 * @returns {HTMLElement | null}
 */
export function chatSidenavContent() {
    const el = document.querySelector(
        Selectors.Gemini.CHAT_STAGE_SIDENAV_CONTENT,
    );
    return el instanceof HTMLElement ? el : null;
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
 * Guards until nagBox or convList is present — same pattern as sidebarScroller().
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
 * NOTE: unused
 *
 * Checks if the live view element exists in the DOM.
 * @returns {boolean}
 */
export function liveViewExists() {
    return Boolean(document.querySelector("#liveView"));
}
