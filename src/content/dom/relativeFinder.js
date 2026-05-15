/* relativeFinder.js */
import * as Selectors from "content/core/selectors.js";

/**
 *NOTE: unused (legacy)
 *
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
        Selectors.Gemini.OVERLAY_NEW_CHAT_DIALOG_CONFIRM_BUTTON,
    );

    if (!(btn instanceof HTMLElement)) return null;

    return btn;
}

/**
 * find the sibling of a menuBtn, and its title.
 * @param {HTMLElement | null} menuContainer
 * @returns {{ item: HTMLElement, title: string } | null}
 */
export function sidebarItem(menuContainer) {
    if (!(menuContainer instanceof HTMLElement)) return null;

    const item = menuContainer.parentElement;

    if (!(item instanceof HTMLElement)) return null;

    const title = item.textContent?.trim() || "";

    return { item, title };
}

/**
 * NOTE: unused
 *
 *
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
 * NOTE: Unused.
 *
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

/**
 * Finds and validates the required elements within the action menu fragment.
 * @param {DocumentFragment} fragment
 * @returns {{ boundingBox: HTMLElement, backdrop: HTMLElement, menuPanel: HTMLElement } | null}
 */
export function actionMenuElements(fragment) {
    const boundingBox = fragment.querySelector(
        Selectors.Gemini.OVERLAY_CDK_OVERLAY_CONNECTED_POSITION_BOUNDING_BOX,
    );
    const backdrop = fragment.querySelector(
        Selectors.Gemini.OVERLAY_CDK_OVERLAY_BACKDROP,
    );
    const menuPanel = fragment.querySelector(
        Selectors.Gemini.OVERLAY_ITEM_MENU_DIALOG_MAT_MDC_MENU_PANEL,
    );

    if (
        boundingBox instanceof HTMLElement &&
        backdrop instanceof HTMLElement &&
        menuPanel instanceof HTMLElement
    ) {
        return { boundingBox, backdrop, menuPanel };
    }

    console.warn(
        "getActionMenuElements: failed to find all required elements.",
    );
    return null;
}

/**
 * Finds and validates the required elements within the delete dialog fragment.
 * @param {DocumentFragment} fragment
 * @returns {{ confirmBtn: HTMLElement, cancelBtn: HTMLElement, backdrop: HTMLElement } | null}
 */
export function deleteDialogElements(fragment) {
    const confirmBtn = fragment.querySelector(
        Selectors.Gemini.OVERLAY_DELETE_DIALOG_CONFIRM,
    );
    const cancelBtn = fragment.querySelector(
        Selectors.Gemini.OVERLAY_DELETE_DIALOG_CANCEL,
    );
    const backdrop = fragment.querySelector(
        Selectors.Gemini.OVERLAY_CDK_OVERLAY_BACKDROP,
    );

    if (
        confirmBtn instanceof HTMLElement &&
        cancelBtn instanceof HTMLElement &&
        backdrop instanceof HTMLElement
    ) {
        return { confirmBtn, cancelBtn, backdrop };
    }

    console.warn(
        "getDeleteDialogElements: failed to find all required elements.",
    );
    return null;
}

/**
 * Finds and validates the required elements within the rename dialog fragment.
 * @param {DocumentFragment} fragment
 * @returns {{ renameBtn: HTMLElement, cancelBtn: HTMLElement, input: HTMLInputElement, backdrop: HTMLElement } | null}
 */
export function renameDialogElements(fragment) {
    const renameBtn = fragment.querySelector(
        Selectors.Gemini.OVERLAY_RENAME_DIALOG_RENAME_BUTTON,
    );
    const cancelBtn = fragment.querySelector(
        Selectors.Gemini.OVERLAY_RENAME_DIALOG_CANCEL_BUTTON,
    );
    const input = fragment.querySelector(
        Selectors.Gemini.OVERLAY_RENAME_DIALOG_INPUT,
    );
    const backdrop = fragment.querySelector(
        Selectors.Gemini.OVERLAY_CDK_OVERLAY_BACKDROP,
    );

    if (
        renameBtn instanceof HTMLElement &&
        cancelBtn instanceof HTMLElement &&
        input instanceof HTMLInputElement &&
        backdrop instanceof HTMLElement
    ) {
        return { renameBtn, cancelBtn, input, backdrop };
    }

    console.warn(
        "getRenameDialogElements: failed to find all required elements.",
    );
    return null;
}
