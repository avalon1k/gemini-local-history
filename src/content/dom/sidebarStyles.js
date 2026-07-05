/* src/content/dom/sidebarStyles.js */

/**
 * Stamps GLH identifiers onto a sidebar shim fragment after template creation.
 * Stable anchors: custom element names, data-test-id attributes.
 * @param {DocumentFragment|HTMLElement} shim
 * @param {"history"|"notebook"} type
 * @returns {void}
 */
export function stampShim(shim, type) {
    const isNotebook = type === "notebook";

    if (!shim) return;
    const section =
        shim instanceof HTMLElement && shim.matches("expandable-section")
            ? shim
            : shim.querySelector("expandable-section");
    if (!section || !(section instanceof HTMLElement)) return; // Defensive

    section.classList.add("glh-element");
    section.id = isNotebook ? "glh-notebook-shim" : "glh-sidebar-shim";

    const toggleBtn = section.querySelector(
        '[data-test-id="expandable-section-toggle"]',
    );
    if (toggleBtn) {
        toggleBtn.id = isNotebook
            ? "glh-notebook-expand-button"
            : "glh-expand-button";
    }

    const toggleIcon = section.querySelector("gem-icon.toggle-icon mat-icon");
    if (toggleIcon) {
        toggleIcon.id = isNotebook
            ? "glh-notebook-expand-icon"
            : "glh-expand-icon";
    }

    const navList = section.querySelector("mat-nav-list");
    if (navList) {
        navList.id = isNotebook ? "glh-notebook-item-list" : "glh-item-list";
        navList.classList.add("glh-item-list");
    }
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
    if (titleSpan) {
        titleSpan.classList.add("glh-item-title");
    }

    const actionBtn = item.querySelector(
        '[data-test-id="actions-menu-button"] button',
    );
    if (actionBtn) {
        actionBtn.classList.add("glh-item-button");
    }
}
