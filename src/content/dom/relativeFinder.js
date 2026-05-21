/* relativeFinder.js */
import * as Selectors from "content/core/selectors.js";
import { Logger } from "content/core/logger.js";

/**
 * Determines if the Gemini sidebar is currently visible.
 * @param {HTMLElement | null} infiniteScroller
 * @returns {boolean}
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

    return {
        userQuery: userQuery instanceof HTMLElement ? userQuery : null,
        modelResponse:
            modelResponse instanceof HTMLElement ? modelResponse : null,
    };
}

/**
 * @param {HTMLElement | null} menuContainer
 * @returns {{ item: HTMLElement, title: string } | null}
 */
export function sidebarItem(menuContainer) {
    if (!(menuContainer instanceof HTMLElement)) return null;

    const item = menuContainer.closest(".glh-item");
    if (!(item instanceof HTMLElement)) return null;
    console.log("menuContainer: ", menuContainer);
    console.log("item: ", item);

    const title = item.textContent?.trim() || "";
    return { item, title };
}

/**
 * Finds the bard avatar completion indicator within a turn container.
 * @param {HTMLElement} turnContainer
 * @returns {HTMLElement | null}
 */
export function bardAvatarCompletion(turnContainer) {
    const bardAvatar = turnContainer.querySelector(
        Selectors.Gemini.BARD_AVATAR_COMPLETION,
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

    Logger.Dialogs.WARN_MENU_ELEMENTS();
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

    Logger.Dialogs.WARN_DELETE_ELEMENTS();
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

    Logger.Dialogs.WARN_RENAME_ELEMENTS();
    return null;
}

/**
 * Finds the newest (last) turn container within liveView.
 * @param {HTMLElement} liveView
 * @returns {HTMLElement | null}
 */
export function newestTurnContainer(liveView) {
    const turns = liveView.querySelectorAll(
        Selectors.Gemini.CHAT_STAGE_TURN_CONTAINER,
    );
    return turns.length > 0
        ? /** @type {HTMLElement} */ (turns[turns.length - 1])
        : null;
}
