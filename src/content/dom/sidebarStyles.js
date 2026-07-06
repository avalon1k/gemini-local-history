/* src/content/dom/sidebarStyles.js */

/**
 * Stamps GLH identifiers onto a sidebar shim after template creation.
 * Stable anchors: custom element names, data-test-id attributes.
 * @param {HTMLElement} shim
 * @param {"history"|"notebook"} type
 * @returns {void}
 */
export function stampShim(shim, type) {
    const isNotebook = type === "notebook";

    shim.classList.add("glh-element"); // lifecycle.js::cleanupExtension
    shim.classList.add("glh-cleanup-sidebar"); // DOM_SIDEBAR_CLOSED
    shim.id = isNotebook ? "glh-notebook-shim" : "glh-sidebar-shim";

    const toggleBtn = shim.querySelector(
        '[data-test-id="expandable-section-toggle"]',
    );
    toggleBtn.id = isNotebook
        ? "glh-notebook-expand-button"
        : "glh-expand-button";

    const toggleIcon = shim.querySelector("gem-icon.toggle-icon mat-icon");
    toggleIcon.id = isNotebook ? "glh-notebook-expand-icon" : "glh-expand-icon";

    const navList = shim.querySelector("mat-nav-list");
    navList.id = isNotebook ? "glh-notebook-item-list" : "glh-item-list";
    navList.classList.add("glh-item-list");
}

/**
 * Stamps GLH identifiers onto a sidebar item element after template creation.
 * Stable anchors: span.title-text class, data-test-id on the actions button wrapper.
 * @param {HTMLElement} item
 * @param {boolean} isNotebook
 * @returns {void}
 */
export function stampItem(item, isNotebook) {
    item.classList.add("glh-item");

    if (isNotebook) {
        item.setAttribute("data-glh-is-notebook", "true");
    }

    const titleSpan = item.querySelector("span.title-text");
    titleSpan.classList.add("glh-item-title");

    const actionBtn = item.querySelector(
        '[data-test-id="actions-menu-button"] button',
    );
    actionBtn.classList.add("glh-item-button");
}
