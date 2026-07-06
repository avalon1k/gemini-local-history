/* sidebar.js */
import * as Db from "content/db.js";
import * as Events from "content/core/events.js";
import * as Templates from "content/core/templates.js";
import * as RelativeFind from "content/dom/relativeFinder.js";
import * as Utils from "content/core/utils.js";
import * as Dialogs from "content/modules/dialogs.js";
import * as Router from "content/core/router.js";
import * as MenuActions from "content/modules/menuActions.js";
import * as Selectors from "content/core/selectors.js";
import * as Find from "content/dom/finder.js";
import * as ViewStyles from "content/dom/viewStyles.js";
import * as SidebarStyles from "content/dom/sidebarStyles.js";
import * as Views from "content/modules/views.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

// TODO @priority(low): Pin/Hover Icon Sync: Mirror native Gemini and add a new Pinned and Unpinned icon that is toggled visible on sidebar item hover. - When a chat is pinned, hide the 3-dot actions button and un-hide the pin icon.
// - When that specific pinned chat is hovered, hide the pin icon and show the 3-dot button.
// - When the chat is unpinned, hide/remove the pin icon.

/**
 * @typedef {Object} ChatListRecord
 * @property {string} title
 * @property {string} url
 */

/**
 * @typedef {Object} NewChat
 * @property {boolean} isNotebook
 */

/**
 * @typedef {Object} NotebookChatListRecord
 * @property {string} title
 * @property {string} url
 * @property {string} notebookTitle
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
 * @typedef {Object} AppDomDestroyedEvent
 * @property {boolean} liveViewDestroyed
 */

/**
 * Returns true if the current viewport is mobile (≤959px).
 * @returns {boolean}
 */
function isMobileVP() {
    return window.matchMedia("(max-width: 959px)").matches;
}

/**
 * Bootstraps the sidebar extension logic.
 *
 * @param {HTMLElement} infiniteScroller
 * @returns {void}
 */
export function initSidebar(infiniteScroller) {
    const currentlyOpen = RelativeFind.isSidebarOpen(infiniteScroller);
    const wasNull = State.Sidebar.isOpen === null;

    // NOTE: Syncing State.Sidebar.isOpen here prevents races with detector.js
    State.Sidebar.isOpen = currentlyOpen;

    if (currentlyOpen) {
        if (wasNull) {
            Logger.Sidebar.LOG_SIDEBAR_OPEN();
        }
        renderLocal(infiniteScroller).then(() => {
            if (Views.onArchive()) {
                setSidebarItemAsSelectedByUrl(State.Nav.currentViewUrl);
            }
            checkNewChatButtonState();
        });
    }

    /* ------- Sidebar Event Listeners ------- */
    Events.listenGroup(
        "SIDEBAR",
        Events.Type.APP_URL_UPDATE,
        async (/** @type {CustomEvent<NewChat>} */ { detail }) => {
            const { isNotebook } = detail;

            Logger.Sidebar.LOG_URL_UPDATE();
            // APP_URL_UPDATE fires after a new turn is scraped.
            // Guard here — no point prepending if sidebar is collapsed.
            if (!RelativeFind.isSidebarOpen(infiniteScroller)) return;

            let records = await (isNotebook
                ? Db.getRecentNotebookChatList(1, State.Session.email)
                : Db.getRecentChatList(1, State.Session.email));

            // Defensive
            if (!records.length) return;

            let selector = isNotebook
                ? "#glh-notebook-item-list"
                : "#glh-item-list";
            let itemList = infiniteScroller.querySelector(selector);
            // Defensive
            if (!itemList) return;

            let newItem = isNotebook
                ? createItem(
                      /** @type {NotebookChatListRecord} */ /** @type {any} */ (
                          records[0]
                      ),
                      isMobileVP()
                          ? Templates.Sidebar.MOBILE_NOTEBOOK_ITEM
                          : Templates.Sidebar.NOTEBOOK_ITEM,
                      true,
                  )
                : createItem(
                      /** @type {ChatListRecord} */ (records[0]),
                      isMobileVP()
                          ? Templates.Sidebar.MOBILE_ITEM
                          : Templates.Sidebar.ITEM,
                      false,
                  );

            itemList.prepend(newItem);
        },
    );

    Events.listenGroup("SIDEBAR", Events.Type.APP_CHAT_RENAMED, (e) => {
        const { item, newTitle } =
            /** @type {CustomEvent<ChatRenamedEvent>} */ (e).detail;

        const titleEl = item.querySelector(".glh-item-title");
        if (titleEl) titleEl.textContent = newTitle;
    });

    Events.listenGroup("SIDEBAR", Events.Type.APP_CHAT_DELETED, (e) => {
        const { item } = /** @type {CustomEvent<ChatItemEvent>} */ (e).detail;
        item.remove();
    });

    Events.listenGroup("SIDEBAR", Events.Type.APP_CHAT_PINNED, (e) => {
        const { item } = /** @type {CustomEvent<ChatItemEvent>} */ (e).detail;
        // move item from existing location to top
        item.remove();

        const isNotebook = RelativeFind.isNotebookItem(item);
        const selector = isNotebook
            ? "#glh-notebook-item-list"
            : "#glh-item-list";
        const itemList = infiniteScroller.querySelector(selector);
        if (!itemList) return; // Mostly defensive
        itemList.prepend(item);
    });

    Events.listenGroup("SIDEBAR", Events.Type.APP_CHAT_UNPINNED, () => {
        // This is needed because the unpinned item could be in or out of the sidebar after this.
        // We don't care, so just reset
        renderLocal(infiniteScroller);
    });

    Events.listenGroup("SIDEBAR", Events.Type.DOM_SIDEBAR_OPENED, async () => {
        Find.nativeNotebooks()?.classList.remove("glh-notebook-hidden");
        await renderLocal(infiniteScroller);
        // If we closed sidebar while on viewing an archive, we need to re-select it
        if (Views.onArchive()) {
            setSidebarItemAsSelectedByUrl(State.Nav.currentViewUrl);
        }
        checkNewChatButtonState();
    });

    Events.listenGroup("SIDEBAR", Events.Type.DOM_SIDEBAR_CLOSED, () => {
        removeSidebarElements();
        Find.nativeNotebooks()?.classList.add("glh-notebook-hidden");
    });
    Events.listenGroup(
        "SIDEBAR",
        Events.Type.APP_DOM_DESTROYED,
        (/** @type {CustomEvent<AppDomDestroyedEvent>} */ { detail }) => {
            const { liveViewDestroyed } = detail;
            if (liveViewDestroyed) {
                resetLiveViewItemSelection();
            }
            setSidebarItemAsSelected(null); // this is safe.
        },
    );
    Events.listenGroup(
        "SIDEBAR",
        Events.Type.APP_VIEW_SWITCH,
        (
            /** @type {CustomEvent<import("content/modules/views.js").ViewSwitchEvent>} */ {
                detail,
            },
        ) => {
            const { mode } = detail;
            if (mode === Events.Mode.RESET_TO_LIVE) {
                resetLiveViewItemSelection();
                // We need generic item to also cover resetToLive() while on archive case.
                setSidebarItemAsSelected(null);
            }
            // Enable on archive views, disable on live views.
            checkNewChatButtonState();
        },
    );

    // Sync from other tabs
    Events.onBroadcast("SIDEBAR", async (data) => {
        if (data.mode !== Events.Mode.BROADCAST_SYNC_HISTORY) return;
        await syncHistory(infiniteScroller, data?.deletedUrl);
    });

    // Sync for the current tab after a full DB purge
    Events.listenGroup("SIDEBAR", Events.Type.APP_DB_PURGE, async (e) => {
        const { deletedUrl } = /** @type {CustomEvent} */ (e).detail;
        await syncHistory(infiniteScroller, deletedUrl);
    });

    // Sidebar item clicks — handles both chat and notebook items via shared .glh-item class
    Events.listenGroup("SIDEBAR", "click", (e) => {
        // Only handle clicks inside the infinite scroller
        if (infiniteScroller.contains(/** @type {Node} */ (e.target))) {
            handleSidebarClick(e);
        }
    });

    Logger.Sidebar.LOG_INITIALIZED();
}

/**
 * Orchestrator: clears all sidebar elements then renders notebooks above history.
 * @param {HTMLElement} infiniteScroller - The native Gemini scroller element.
 * @returns {Promise<void>}
 */
export async function renderLocal(infiniteScroller) {
    removeSidebarElements();
    const isMobile = isMobileVP();
    await renderLocalNotebooks(infiniteScroller, isMobile);
    await renderLocalHistory(infiniteScroller, isMobile);
}

/**
 * Renders the "Local Notebooks" expandable section.
 * @param {HTMLElement} infiniteScroller - The native Gemini scroller element.
 * @param {boolean} isMobile
 * @returns {Promise<void>}
 */
async function renderLocalNotebooks(infiniteScroller, isMobile) {
    const records = await Db.getRecentNotebookChatList(25, State.Session.email);

    const shimTemplate = isMobile
        ? Templates.Sidebar.MOBILE_NOTEBOOK_SHIM
        : Templates.Sidebar.NOTEBOOK_SHIM;
    const itemTemplate = isMobile
        ? Templates.Sidebar.MOBILE_NOTEBOOK_ITEM
        : Templates.Sidebar.NOTEBOOK_ITEM;

    const shim = createFragmentFromRecords(
        records,
        shimTemplate,
        (record) => createItem(record, itemTemplate, true),
        "notebook",
    );

    const toggleBtn = /** @type {HTMLElement} */ (
        shim.querySelector("#glh-notebook-expand-button")
    );
    await applyExpandedState(shim, "notebooks");
    toggleBtn.addEventListener("click", () => handleExpandableClick(toggleBtn));

    const chatHistory = infiniteScroller.querySelector(
        Selectors.Gemini.SIDEBAR_NATIVE_CHAT_HISTORY,
    );
    chatHistory.parentNode.insertBefore(shim, chatHistory);
}

/**
 * Renders the "Local History" expandable section.
 * @param {HTMLElement} infiniteScroller - The native Gemini scroller element.
 * @param {boolean} isMobile
 * @returns {Promise<void>}
 */
async function renderLocalHistory(infiniteScroller, isMobile) {
    /* TODO:
     * Eventually this needs to be dynamic — more records fetched as you scroll.
     * Currently hardcoded at 25.
     */
    const records = await Db.getRecentChatList(25, State.Session.email);

    const shimTemplate = isMobile
        ? Templates.Sidebar.MOBILE_SHIMMED_SIDEBAR
        : Templates.Sidebar.SHIMMED_SIDEBAR;
    const itemTemplate = isMobile
        ? Templates.Sidebar.MOBILE_ITEM
        : Templates.Sidebar.ITEM;

    const shim = createFragmentFromRecords(
        records,
        shimTemplate,
        (record) => createItem(record, itemTemplate, false),
        "history",
    );

    const toggleBtn = /** @type {HTMLElement} */ (
        shim.querySelector("#glh-expand-button")
    );
    await applyExpandedState(shim, "chats");
    toggleBtn.addEventListener("click", () => handleExpandableClick(toggleBtn));

    const chatHistory = infiniteScroller.querySelector(
        Selectors.Gemini.SIDEBAR_NATIVE_CHAT_HISTORY,
    );
    chatHistory.parentNode.insertBefore(shim, chatHistory);
    chatHistory.classList.add("glh-activity-hidden");
}

/**
 * Restores the expanded/collapsed state of a section from storage.
 * @param {DocumentFragment} shim
 * @param {string} storageKey
 * @returns {Promise<void>}
 */
async function applyExpandedState(shim, storageKey) {
    const expandableEl = shim.querySelector(
        `expandable-section[storagekey="${storageKey}"]`,
    );
    // Defensive
    if (!expandableEl) return;

    const sectionsKey = `GLH_EXPANDED_SECTIONS_${State.Session.email}`;
    const data = await browser.storage.local.get(sectionsKey);
    const expandedSections = data[sectionsKey] || {};

    const isExpanded = expandedSections[storageKey] !== false;

    // Use the default value from the shim (true) if true or undefined
    if (isExpanded) return;

    expandableEl.classList.remove("expanded");

    const toggleBtn = expandableEl.querySelector(
        "[data-test-id='expandable-section-toggle']",
    );
    toggleBtn.setAttribute("aria-expanded", "false");

    const icon = toggleBtn.querySelector("[id$='-expand-icon']");
    icon.setAttribute("data-mat-icon-name", "keyboard_arrow_right");
    icon.setAttribute("fonticon", "keyboard_arrow_right");
    icon.setAttribute("name", "keyboard_arrow_right");
}

/**
 * Handles clicking on expandable headers and toggles/saves their state.
 * @param {HTMLElement} toggleBtn
 * @returns {Promise<void>}
 */
async function handleExpandableClick(toggleBtn) {
    const expandableEl = toggleBtn.parentElement;
    expandableEl.classList.toggle("expanded");

    const isExpanded = expandableEl.classList.contains("expanded");

    toggleBtn.setAttribute("aria-expanded", isExpanded ? "true" : "false");

    const icon = toggleBtn.querySelector("[id$='-expand-icon']");
    const iconType = isExpanded
        ? "keyboard_arrow_down"
        : "keyboard_arrow_right";
    icon.setAttribute("data-mat-icon-name", iconType); // not necessary
    icon.setAttribute("fonticon", iconType);
    icon.setAttribute("name", iconType);

    const storageKey = expandableEl.getAttribute("storagekey");
    // Defensive
    if (!storageKey) return;

    const sectionsKey = `GLH_EXPANDED_SECTIONS_${State.Session.email}`;
    const data = await browser.storage.local.get(sectionsKey);
    const expandedSections = data[sectionsKey] || {};
    expandedSections[storageKey] = isExpanded;
    await browser.storage.local.set({ [sectionsKey]: expandedSections });
}

/**
 * Transforms database records into a UI component tree.
 * Both shim templates share the `.glh-item-list` class on their nav list.
 * @param {ChatListRecord[] | NotebookChatListRecord[]} records
 * @param {string} shimTemplate
 * @param {function} itemFactory
 * @param {"history"|"notebook"} type - needed for stamping "glh" identifiers to shim
 * @returns {DocumentFragment}
 */
function createFragmentFromRecords(records, shimTemplate, itemFactory, type) {
    const fragment = document.createDocumentFragment();

    // 1. Create top-level structural component
    const shim = Utils.createElementFromTemplate(shimTemplate);
    SidebarStyles.stampShim(shim, type);
    const itemList = shim.querySelector(".glh-item-list");

    // 2. Map records to element nodes
    const items = records.map((record) => itemFactory(record)).filter(Boolean); // Defensive

    // 3. Assemble the tree
    itemList.append(...items);
    fragment.append(shim);
    return fragment;
}

/**
 * Creates a single sidebar item element from a chat DB record.
 * @param {ChatListRecord | NotebookChatListRecord} record
 * @param {string} template
 * @param {boolean} isNotebook
 * @returns {HTMLElement}
 */
function createItem(record, template, isNotebook) {
    // CHORE: please scope all of these to "#glh-notebook-shim" to avoid this confusion,
    // and so we can reuse all classes. Also remove ids from both, and just use scope + className.
    const item = Utils.createElementFromTemplate(template);
    SidebarStyles.stampItem(item, isNotebook);
    item.setAttribute("data-glh-sidebar-url", record.url);

    const titleEl = item.querySelector(".glh-item-title");
    titleEl.textContent = record.title;

    const itemLink = item.querySelector("a");
    itemLink.removeAttribute("href"); // stop gemini's event listener from (somehow) attaching to our item
    itemLink.setAttribute("aria-label", record.title);

    const btn = item.querySelector(".glh-item-button");
    btn.setAttribute("aria-label", `More options for ${record.title}`);

    // Show a [LIVE] badge on the live chat
    if (record.url === State.Nav.liveViewUrl) {
        itemLink.classList.add("glh-live-view");
    }

    return item;
}

/**
 * Purges all extension-injected sidebar elements.
 * @returns {void}
 */
export function removeSidebarElements() {
    Utils.removeElementsByClass("glh-cleanup-sidebar"); // removes our top level shims
}

/**
 * Global click delegator for the sidebar scroller.
 * Handles both chat and notebook items via shared .glh-item class.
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
        Logger.Sidebar.LOG_SAME_URL();
        return;
    }

    setSidebarItemAsSelected(item);
    await Router.navigateToChat(clickedUrl);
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
 * Removes the live-view badge styling from all sidebar items if there is no active live chat.
 * @returns {void}
 */
export function resetLiveViewItemSelection() {
    if (State.Nav.liveViewUrl === "") {
        document
            .querySelectorAll("a.glh-live-view")
            ?.forEach((e) => e.classList.remove("glh-live-view"));
    }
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

/**
 * Checks and restores/inerts the New Chat button state depending on archive view.
 * @returns {void}
 */
function checkNewChatButtonState() {
    const btn = Find.newChatBtn();
    if (!btn) return;

    const onArchive = Views.onArchive();
    const btnEnabled = ViewStyles.isNewChatButtonEnabled(btn);

    const isNewChat = State.Nav.liveViewUrl === "";

    if (onArchive) {
        // enable "New Chat" button on archive views
        if (!btnEnabled) {
            ViewStyles.toggleNewChatButton(btn, true);
        }
    } else {
        // disable "New Chat" button on live view (without active chat)
        if (isNewChat && btnEnabled) {
            ViewStyles.toggleNewChatButton(btn, false);
        }
    }
}

/**
 * Shared handler for cross-tab broadcast and same-tab purge.
 * Re-renders the sidebar and resets state for a deleted/purged URL.
 * @param {HTMLElement} infiniteScroller
 * @param {string?} [deletedUrl]
 * @returns {Promise<void>}
 */
async function syncHistory(infiniteScroller, deletedUrl) {
    if (deletedUrl) {
        MenuActions.handleChatDeletion(deletedUrl);
    }

    Logger.Sidebar.LOG_BROADCAST_SYNC();
    if (RelativeFind.isSidebarOpen(infiniteScroller)) {
        await renderLocal(infiniteScroller);
        // If we closed sidebar while on viewing an archive, we need to re-select it
        if (Views.onArchive()) {
            setSidebarItemAsSelectedByUrl(State.Nav.currentViewUrl);
        }
    }
}
