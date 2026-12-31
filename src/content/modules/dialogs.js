/* dialog.js */
import * as MenuActions from "content/modules/menuActions.js";
import * as Utils from "content/core/utils.js";
import * as Templates from "content/core/templates.js";
import * as Selectors from "content/core/selectors.js";
import * as Find from "content/dom/finder.js";
import * as RelativeFind from "content/dom/relativeFinder.js";

/**
 * Ensures the overlay container exists in the DOM.
 * @returns {HTMLElement | null}
 */
function getOrCreateOverlayContainer() {
    let overlayContainer = Find.overlayContainer();
    if (!overlayContainer) {
        overlayContainer = document.createElement("div");
        overlayContainer.className = "cdk-overlay-container";
        document.body.appendChild(overlayContainer);
    }
    return overlayContainer instanceof HTMLElement ? overlayContainer : null;
}

/**
 * Creates and initializes the item action menu.
 * @param {HTMLElement} menuBtnContainer - The container of the button that triggered the menu.
 * @returns {void}
 */
export function sidebarActionMenu(menuBtnContainer) {
    const rect = menuBtnContainer.getBoundingClientRect();
    const fragment = Utils.createFragmentFromTemplate(
        Templates.Overlay.ITEM_MENU_DIALOG,
    );

    const elements = RelativeFind.actionMenuElements(fragment);
    if (!elements) return;

    const { boundingBox, backdrop, menuPanel } = elements;
    applyMenuPosition(boundingBox, rect);

    const overlayContainer = getOrCreateOverlayContainer();
    if (!overlayContainer) return;

    overlayContainer.innerHTML = "";
    overlayContainer.appendChild(fragment);

    const trigger = menuBtnContainer.querySelector(".glh-item-button");
    menuBtnContainer.setAttribute("aria-expanded", "true");
    const close = () => {
        handleCloseMenu(overlayContainer);
        // Desktop rows hide the button until hover, focus or expansion.
        // Restore focus while the expanded state still makes it visible.
        if (trigger instanceof HTMLElement)
            trigger.focus({ preventScroll: true });
        menuBtnContainer.setAttribute("aria-expanded", "false");
    };

    backdrop.addEventListener("click", close);
    // The page reuses its overlay container. Scope the listener to this menu.
    menuPanel.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        close();
    });
    menuPanel.addEventListener("click", (e) =>
        handleMenuClick(e, close, menuBtnContainer),
    );

    const firstItem = menuPanel.querySelector(
        Selectors.Gemini.OVERLAY_ITEM_MENU_DIALOG_MAT_MDC_MENU_ITEM,
    );
    const initialFocus =
        firstItem instanceof HTMLElement ? firstItem : menuPanel;
    initialFocus.focus({ preventScroll: true });
}

/**
 * Applies fixed positioning to the menu bounding box relative to the trigger button.
 * @param {HTMLElement} boundingBox
 * @param {DOMRect} triggerRect
 * @returns {void}
 */
function applyMenuPosition(boundingBox, triggerRect) {
    Object.assign(boundingBox.style, {
        position: "fixed",
        inset: "0",
        top: `${triggerRect.top}px`,
        left: `${triggerRect.right + 8}px`,
        width: "auto",
        height: "auto",
        zIndex: "1000",
        display: "flex",
    });
}

/**
 * Closes the menu by clearing the overlay container.
 * @param {HTMLElement} overlayContainer
 * @returns {void}
 */
function handleCloseMenu(overlayContainer) {
    overlayContainer.innerHTML = "";
}

/**
 * Handles keyboard events for the menu.
 * @param {KeyboardEvent} event
 * @param {HTMLElement} overlayContainer
 * @returns {void}
 */
function handleKeyDown(event, overlayContainer) {
    if (event.key === "Escape") {
        handleCloseMenu(overlayContainer);
    }
}

/**
 * Handles clicks on menu items and triggers corresponding actions.
 * @param {MouseEvent} event
 * @param {() => void} close
 * @param {HTMLElement} menuBtnContainer
 * @returns {void}
 */
function handleMenuClick(event, close, menuBtnContainer) {
    if (!(event.target instanceof HTMLElement)) return;

    const actionBtn = event.target.closest(
        Selectors.Gemini.OVERLAY_ITEM_MENU_DIALOG_MAT_MDC_MENU_ITEM,
    );
    if (!actionBtn) return;

    const actionId = actionBtn.getAttribute("data-test-id");

    const sidebarData = RelativeFind.sidebarItem(menuBtnContainer);
    if (!sidebarData) return;

    const { item, title } = sidebarData;
    const url = item.getAttribute("data-glh-sidebar-url");

    switch (actionId) {
        case "download-button":
            close();
            MenuActions.downloadChat(url);
            break;
        case "pin-button":
            close();
            MenuActions.pinChat(url, item);
            break;
        case "rename-button":
            close();
            showRenameDialog(url, title, item);
            break;
        case "delete-button":
            close();
            showDeleteDialog(url, item);
            break;
        default:
            break; // This will never get hit, because items are my custom elements (safe)
    }
}

/**
 * Stamps the delete confirm dialog and attaches confirm/cancel/backdrop listeners.
 * @param {string} url
 * @param {HTMLElement} item
 * @returns {void}
 */
function showDeleteDialog(url, item) {
    const overlayContainer = Find.overlayContainer();
    if (!overlayContainer) return;

    const fragment = Utils.createFragmentFromTemplate(
        Templates.Overlay.DELETE_DIALOG,
    );

    const elements = RelativeFind.deleteDialogElements(fragment);
    if (!elements) return;
    const { confirmBtn, cancelBtn, backdrop } = elements;

    confirmBtn.addEventListener("click", () => {
        handleCloseMenu(overlayContainer);
        MenuActions.deleteChat(url, item);
    });

    cancelBtn.addEventListener("click", () =>
        handleCloseMenu(overlayContainer),
    );
    backdrop.addEventListener("click", () => handleCloseMenu(overlayContainer));

    overlayContainer.addEventListener("keydown", (e) =>
        handleKeyDown(e, overlayContainer),
    );

    overlayContainer.appendChild(fragment);
}

/**
 * Stamps the rename dialog and attaches rename/cancel/backdrop listeners.
 * @param {string} url
 * @param {string} currentTitle
 * @param {HTMLElement} item
 * @returns {void}
 */
function showRenameDialog(url, currentTitle, item) {
    const overlayContainer = Find.overlayContainer();
    if (!overlayContainer) return;

    const fragment = Utils.createFragmentFromTemplate(
        Templates.Overlay.RENAME_DIALOG,
    );

    const elements = RelativeFind.renameDialogElements(fragment);
    if (!elements) return;
    const { renameBtn, cancelBtn, input, backdrop } = elements;

    input.value = currentTitle;

    // TODO: auto-focus, Enter key binding, fix default focus style

    input.addEventListener("input", () => {
        const isDiff = input.value.trim() !== currentTitle;
        renameBtn.toggleAttribute("disabled", !isDiff);
        renameBtn.classList.toggle("mat-mdc-button-disabled", !isDiff);
    });

    renameBtn.addEventListener("click", () => {
        const newTitle = input.value.trim();
        if (!newTitle) return;
        handleCloseMenu(overlayContainer);
        MenuActions.renameChat(url, newTitle, item);
    });

    cancelBtn.addEventListener("click", () =>
        handleCloseMenu(overlayContainer),
    );
    backdrop.addEventListener("click", () => handleCloseMenu(overlayContainer));

    overlayContainer.addEventListener("keydown", (e) =>
        handleKeyDown(e, overlayContainer),
    );

    overlayContainer.appendChild(fragment);
}
