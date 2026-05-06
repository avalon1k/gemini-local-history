/* relativeFinder.js */
import * as Selectors from "content/core/selectors.js";

/**
 * @param {HTMLElement | null} element - The element to check or search within.
 * @returns {HTMLElement | null} The button element if found, otherwise null.
 */
export function thumbUpButton(element) {
    if (!(element instanceof HTMLElement)) return null;

    if (element.matches(Selectors.Gemini.MODEL_RESPONSE_THUMB_UP_BUTTON)) {
        return element;
    }

    const btn = element.querySelector(
        Selectors.Gemini.MODEL_RESPONSE_THUMB_UP_BUTTON,
    );

    if (!(btn instanceof HTMLElement)) return null;

    return btn;
}

/**
 * Determines if the Gemini sidebar is currently visible.
 * @param {HTMLElement | null} infiniteScroller
 * @returns {boolean} True if the sidebar is expanded.
 */
export function isSidebarOpen(infiniteScroller) {
    if (!(infiniteScroller instanceof HTMLElement)) return false;
    return !infiniteScroller.classList.contains("disable-scroll");
}

/**
 * Finds the core child components within a turn container.
 * @param {HTMLElement | null} turnContainer
 * @returns {{ userQuery: HTMLElement | null, modelResponse: HTMLElement | null }}
 */
export function turnComponents(turnContainer) {
    if (!(turnContainer instanceof HTMLElement)) {
        return { userQuery: null, modelResponse: null };
    }

    const userQuery = turnContainer.querySelector("user-query");
    const modelResponse = turnContainer.querySelector("model-response");

    const components = {
        userQuery: userQuery instanceof HTMLElement ? userQuery : null,
        modelResponse:
            modelResponse instanceof HTMLElement ? modelResponse : null,
    };

    return components;
}

/**
 * Finds the "Confirm" button within the overlayContainer.
 * Scopes the search using the unique Activity link to remain language-agnostic.
 * @param {HTMLElement | null} overlayContainer
 * @returns {HTMLElement | null}
 */
export function confirmButton(overlayContainer) {
    if (!(overlayContainer instanceof HTMLElement)) return null;

    // 1. Structural Check: Does this overlay contain the New Chat "Activity" link?
    // This URL is universal across all languages.
    const activityLink = overlayContainer.querySelector(
        'a[href*="myactivity.google.com/product/gemini"]',
    );

    if (!activityLink) {
        return null;
    }

    // 2. Find the specific confirm button within the same overlay.
    const btn = overlayContainer.querySelector(
        Selectors.Gemini.OVERLAY_NEW_CHAT_CONFIRM_BUTTON,
    );

    if (!(btn instanceof HTMLElement)) return null;

    return btn;
}

/**
 * find the sibling of a menuBtn
 * @param {HTMLElement | null} menuContainer
 * @returns {HTMLElement | null}
 */
export function sidebarItem(menuContainer) {
    if (!(menuContainer instanceof HTMLElement)) return null;

    const item = menuContainer.previousElementSibling; // this is 100% safe. items are my custom elements.

    if (!(item instanceof HTMLElement)) return null;

    return item;
}

/**
 * @param {HTMLElement} turnContainer
 * @returns {boolean}
 */
export function hasSource(turnContainer) {
    return Boolean(
        turnContainer.querySelector(
            Selectors.Gemini.MODEL_RESPONSE_SOURCE_SIGNAL,
        ),
    );
}

/**
 * @param {HTMLElement} turnContainer
 * @returns {boolean}
 */
export function allCitationsFormatted(turnContainer) {
    const sourcesList = turnContainer.querySelector(
        Selectors.Gemini.MODEL_RESPONSE_SOURCES_LIST,
    );
    const citation = Array.from(
        turnContainer.querySelectorAll(
            Selectors.Gemini.MODEL_RESPONSE_CITATION,
        ),
    );
    if (!citation.length) return false; // this is to avoid `[].every() === true`
    return citation.every(
        (s) =>
            s.querySelector(Selectors.Gemini.MODEL_RESPONSE_CITATION_LINK) ||
            s.querySelector(Selectors.Gemini.MODEL_RESPONSE_CITATION_IMG), // some citations get img icons
    );
}
/**
 * @param {HTMLElement} turnContainer
 * @returns {HTMLElement | null}
 */
export function bardAvatarCompletion(turnContainer) {
    const bardAvatar = turnContainer.querySelector(
        'div.avatar_primary_animation[data-test-lottie-animation-status="completed"]',
    );
    return bardAvatar instanceof HTMLElement ? bardAvatar : null;
}
