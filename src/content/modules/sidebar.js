/* sidebar.js */
import * as Db from "content/db.js";
import * as Events from "content/core/customEvents.js";
import * as Templates from "content/core/templates.js";
import * as RelativeFind from "content/dom/relativeFinder.js";
import * as Utils from "content/core/utils.js";
import * as Dialogs from "content/modules/dialogs.js";
import { State } from "content/core/state.js";
import { navigateToChat } from "content/core/router";
import { Logger } from "content/core/logger.js";

/**
 * @typedef {Object} ChatListRecord
 * @property {string} title
 * @property {string} url
 */

/**
 * @typedef {Object} ChatRenamedEvent
 * @property {HTMLElement} item
 * @property {string} newTitle
 */

/**
 * @typedef {Object} ChatItemEvent
 * @property {HTMLElement} item
 */

/**
 * Bootstraps the sidebar extension logic.
 * @param {HTMLElement} infiniteScroller
 * @returns {void}
 */
export function initSidebar(infiniteScroller) {
    // prevent race from DOM_SIDEBAR_OPENED detector.js
    // we just let this win first check, then detector.js sees `State.Sidebar.isRendered === state` and early returns
    if (State.Sidebar.isOpen === null) {
        if (RelativeFind.isSidebarOpen(infiniteScroller)) {
            State.Sidebar.isOpen = true;
            Logger.Sidebar.LOG_SIDEBAR_OPEN();
            renderLocalHistorySidebar(infiniteScroller);
        } else {
            State.Sidebar.isOpen = false;
        }
    }

    if (!State.Sidebar.initialized) {
        /* ------- Sidebar Event Listeners ------- */
        Events.listen(Events.Type.APP_URL_UPDATE, async () => {
            Logger.Sidebar.LOG_URL_UPDATE();
            // APP_URL_UPDATE fires after a new turn is scraped.
            // Guard here — no point prepending if sidebar is collapsed.
            if (!RelativeFind.isSidebarOpen(infiniteScroller)) return;

            const itemList = infiniteScroller.querySelector("#glh-item-list");

            // If we early returned on initial renderLocalHistorySidebar() call due to:
            // (records.length === 0)
            // we need to rebuild
            if (!itemList) {
                renderLocalHistorySidebar(infiniteScroller);
                return;
            }

            // Else use the existing itemList and just prepend the new live chat record
            const records = await Db.getRecentChatList(1, State.Session.email);
            const newRecord = records[0];
            if (!newRecord) return;

            const newItem = createSidebarItem(newRecord);
            itemList.prepend(newItem);
        });

        Events.listen(Events.Type.APP_CHAT_RENAMED, (e) => {
            const { item, newTitle } =
                /** @type {CustomEvent<ChatRenamedEvent>} */ (e).detail;
            const titleEl = item.querySelector(".glh-item-title");
            if (titleEl) titleEl.textContent = newTitle;
        });

        Events.listen(Events.Type.APP_CHAT_DELETED, (e) => {
            const { item } = /** @type {CustomEvent<ChatItemEvent>} */ (e)
                .detail;
            item.remove();
        });

        Events.listen(Events.Type.APP_CHAT_PINNED, (e) => {
            const { item } = /** @type {CustomEvent<ChatItemEvent>} */ (e)
                .detail;
            // move item from existing location to top
            item.remove();

            const itemList = infiniteScroller.querySelector("#glh-item-list");
            if (!itemList) return; // Defensive
            itemList.prepend(item);
        });

        Events.listen(Events.Type.APP_CHAT_UNPINNED, () => {
            // This is needed because the unpinned item could be in or out of the sidebar after this.
            // We don't care, so just reset
            renderLocalHistorySidebar(infiniteScroller);
        });

        Events.listen(Events.Type.DOM_SIDEBAR_OPENED, () => {
            renderLocalHistorySidebar(infiniteScroller);
        });

        Events.listen(Events.Type.DOM_SIDEBAR_CLOSED, () => {
            removeSidebarElements();
        });

        Events.listen(Events.Type.APP_NAVIGATE_AWAY_FROM_APP, () => {
            setSidebarItemAsSelected(null); // this is safe.
        });

        // Sync from other tabs
        Events.onBroadcast((data) => {
            if (data.mode !== Events.Mode.BROADCAST_SYNC_HISTORY) return;

            if (data?.deletedUrl === State.Nav.currentViewUrl) {
                Events.dispatch(Events.Type.APP_VIEW_SWITCH, {
                    mode: Events.Mode.RESET_TO_LIVE,
                    url: window.location.href,
                });
            }

            // New turn scraped in another tab — re-render sidebar to show it.
            Logger.Sidebar.LOG_BROADCAST_SYNC();
            if (RelativeFind.isSidebarOpen(infiniteScroller)) {
                renderLocalHistorySidebar(infiniteScroller);
            }
        });

        // Sidebar item clicks
        infiniteScroller.addEventListener("click", handleSidebarClick);

        State.Sidebar.initialized = true;
    }

    Logger.Sidebar.LOG_INITIALIZED();
}

/**
 * The primary render engine for the sidebar "Local History" section.
 * @param {HTMLElement} infiniteScroller - The native Gemini scroller element.
 * @returns {Promise<void>}
 */
export async function renderLocalHistorySidebar(infiniteScroller) {
    // NOTE: keep in mind the reason for the:
    // ["Couldn’t load pinned chats. Try reloading this page."]
    // overlay/tooltip nag is due to sidebar scrolling. I will most likely need an observer to fix it (immediately delete it)

    // TODO: maybe we should not remove existing elements.
    // The sidebar is stable while closed, so we can actually just update it while hidden.
    // I forgot why I initially did this, but I believe it was because of dupes.
    removeSidebarElements();

    // TODO: this should remove the nagBox and insert header, convList, and GLH SVG when there are no chats.

    // TODO: Check if a sidebar item with data-glh-sidebar-url already exists in the sidebar. If it does, update its title or pin class inline, instead of replacing it.

    /* TODO:
     * Eventually this needs to be dynamic — more records fetched as you scroll.
     * Currently hardcoded at 25.
     */
    const records = await Db.getRecentChatList(25, State.Session.email);

    const shim = createFragmentFromRecords(records.length ? records : []); // includes the items and has ".glh-cleanup-sidebar" for cleanup
    const toggleBtn = /** @type {HTMLElement} */ (
        shim.querySelector("#glh-expand-button")
    );
    toggleBtn.addEventListener("click", () => handleExpandableClick(toggleBtn));

    const anchor = infiniteScroller.querySelector(".chat-history");
    anchor.parentNode.insertBefore(shim, anchor.nextSibling);
    anchor.classList.add("glh-anchor-hidden"); // This hides the nagBox but preserves the existing chat DOM
}

/**
 * @param {HTMLElement} toggleBtn
 * @returns {void}
 */
function handleExpandableClick(toggleBtn) {
    const expandableEl = toggleBtn.parentElement;
    expandableEl.classList.toggle("expanded");

    const isExpanded = expandableEl.classList.contains("expanded");

    toggleBtn.setAttribute("aria-expanded", isExpanded ? "true" : "false");

    const icon = toggleBtn.querySelector("#glh-expand-icon");
    const iconType = isExpanded
        ? "keyboard_arrow_down"
        : "keyboard_arrow_right";
    icon.setAttribute("data-mat-icon-name", iconType); // not necessary
    icon.setAttribute("fonticon", iconType);
    icon.setAttribute("name", iconType);
}

/**
 * Transforms database records into a UI component tree.
 * @param {ChatListRecord[]} records
 * @returns {DocumentFragment | null}
 */
function createFragmentFromRecords(records) {
    const fragment = document.createDocumentFragment();

    // 1. Create top-level structural components
    const shim = Utils.createElementFromTemplate(
        Templates.Sidebar.SHIMMED_SIDEBAR,
    );
    const itemList = shim.querySelector("#glh-item-list");

    // 2. Map records to element nodes
    const items = records
        .map((record) => createSidebarItem(record))
        .filter(Boolean);

    // 3. Assemble the tree
    itemList.append(...items);
    fragment.append(shim);
    return fragment;
}

/**
 * Creates a single sidebar item element from a DB record.
 * @param {ChatListRecord} record
 * @returns {HTMLElement | null}
 */
function createSidebarItem(record) {
    const item = Utils.createElementFromTemplate(Templates.Sidebar.ITEM);
    item.setAttribute("data-glh-sidebar-url", record.url);

    const titleEl = item.querySelector(".glh-item-title");
    titleEl.textContent = record.title;

    const itemLink = item.querySelector("a");
    itemLink.setAttribute("aria-label", record.title);

    const btn = item.querySelector(".glh-item-button");
    btn.setAttribute("aria-label", `More options for ${record.title}`);

    // Mark the currently active chat as selected by default
    if (record.url === State.Nav.currentViewUrl) {
        itemLink.classList.add("glh-selected");
    }

    return item;
}

/**
 * Purges all extension-injected sidebar elements.
 * @returns {void}
 */
export function removeSidebarElements() {
    Utils.removeElementsByClass("glh-cleanup-sidebar"); // removes our top level shim
}

/**
 * Global click delegator for the sidebar scroller.
 * @param {Event} e
 * @returns {Promise<void>}
 */
async function handleSidebarClick(e) {
    if (!(e.target instanceof HTMLElement)) return;

    const menuBtn = e.target.closest(".glh-item-button");
    if (menuBtn instanceof HTMLElement) {
        // we target the btn, then drill up, because the btn has a smaller hitbox
        Dialogs.sidebarActionMenu(menuBtn.parentElement);
        return;
    }

    const item = e.target.closest(".glh-item[data-glh-sidebar-url]");
    if (!(item instanceof HTMLElement)) return;

    const clickedUrl = item.getAttribute("data-glh-sidebar-url");
    if (!clickedUrl) {
        Logger.Sidebar.WARN_MISSING_URL();
        return;
    }
    if (clickedUrl === State.Nav.currentViewUrl) {
        console.log("Gemini Local History: clickedUrl === currentViewUrl");
        return;
    }

    setSidebarItemAsSelected(item);
    await navigateToChat(clickedUrl);
}

/**
 * Manages the visual 'selected' state in the UI.
 * Ensures only one history item is highlighted at a time.
 * @param {HTMLElement | null} item
 * @returns {void}
 */
export function setSidebarItemAsSelected(item) {
    // Remove highlight from whichever items currently have it
    document
        .querySelectorAll(".glh-selected")
        .forEach((el) => el.classList.remove("glh-selected"));

    if (!item) return;
    const itemLink = item.querySelector("a");
    itemLink.classList.add("glh-selected");
}

/**
 * Finds a sidebar item by URL and marks it as selected.
 * @param {string} url
 * @returns {void}
 */
export function setSidebarItemAsSelectedByUrl(url) {
    const sidebarItem = document.querySelector(
        `.glh-item[data-glh-sidebar-url="${url}"]`,
    );
    if (!(sidebarItem instanceof HTMLElement)) {
        Logger.Sidebar.WARN_ITEM_NOT_FOUND(url);
        return;
    }
    setSidebarItemAsSelected(sidebarItem);
}
