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

    if (!(chatHistory instanceof HTMLElement)) {
        console.error(
            "Gemini Local History: Critical Error - CHAT_HISTORY container not found.",
        );
        return null;
    }

    const infiniteScroller = chatHistory.querySelector(
        Selectors.Gemini.CHAT_STAGE_SCROLLER,
    );

    if (!(infiniteScroller instanceof HTMLElement)) {
        console.error(
            "Gemini Local History: Critical Error - CHAT_STAGE_SCROLLER not found inside history.",
        );
        return null;
    }

    return { chatHistory, infiniteScroller };
}

/**
 * Finds the native Gemini sidebar scroller.
 * @returns {HTMLElement | null}
 */
export function sidebarScroller() {
    const scroller = document.querySelector(Selectors.Gemini.SIDEBAR_SCROLLER);

    if (!(scroller instanceof HTMLElement)) {
        console.warn(
            "Gemini Local History: SIDEBAR_SCROLLER not found in document.",
        );
        return null;
    }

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

    if (!(container instanceof HTMLElement)) {
        console.warn("Gemini Local History: OVERLAY_CONTAINER not found.");
        return null;
    }

    return container;
}
