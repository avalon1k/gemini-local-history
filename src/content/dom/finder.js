/* finder.js */
import * as Selectors from "content/core/selectors.js";
import { State } from "content/core/state.js";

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

    return scroller;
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
 * Finds the native .chat-history element.
 * @returns {HTMLElement | null}
 */
export function chatHistory() {
    const chatHistory = document.querySelector(Selectors.Gemini.SIDEBAR_NATIVE_CHAT_HISTORY);
    return chatHistory instanceof HTMLElement ? chatHistory : null;
}

/**
 * Finds the necessary prerequisite DOM anchor elements required before Find.nagBox().
 * 
 * NOTE: We could probably just look for <infinite-scroller>, but this is safer.
 * 
 * @returns {boolean} - Returns true if the native chats expandable section or chat history element exist.
 */
export function activityAnchor() {
    const nativeChats = document.querySelector(Selectors.Gemini.SIDEBAR_NATIVE_CHATS);
    if (nativeChats) return true;
    if (chatHistory()) return true;
    return false;
}

/**
 * Finds the notebook title element on the /notebook/<hash> setup page.
 * Ensures the element is populated with non-empty text content to avoid
 * capturing premature empty strings during SPA routing.
 * @returns {HTMLElement | null}
 */
export function notebookTitle() {
    const el = document.querySelector('[data-test-id="project-name"]');
    if (!(el instanceof HTMLElement)) return null;
    if (!el.textContent.trim()) return null;
    return el;
}

/**
 * Finds the native "New chat" button in the sidebar.
 * @returns {HTMLElement | null}
 */
export function newChatBtn() {
    const el = document.querySelector(Selectors.Gemini.SIDEBAR_NEW_CHAT_BUTTON);
    return el instanceof HTMLElement ? el : null;
}

