/* sidebar.js */
import * as Db from "content/db.js";
import * as Events from "content/core/customEvents.js";
import * as Templates from "content/core/templates.js";
import * as RelativeFind from "content/dom/relativeFinder.js";
import * as Find from "content/dom/finder.js";
import * as Utils from "content/core/utils.js";
import * as Selectors from "content/core/selectors.js";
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
    // Separate flag needed for activity OFF -> ON -> OFF
    // Solves UI flicker on /app route -> non-app with sidebar open
    if (!State.Sidebar.initialOpen) {
        if (RelativeFind.isSidebarOpen(infiniteScroller)) {
            Logger.Sidebar.LOG_SIDEBAR_OPEN();
            renderLocalHistorySidebar(infiniteScroller);
        }
        State.Sidebar.initialOpen = true;
    }

    if (!State.Sidebar.initialized) {
        /* ------- Sidebar Event Listeners ------- */
        Events.listen(Events.Type.APP_URL_UPDATE, async () => {
            Logger.Sidebar.LOG_URL_UPDATE();
            // APP_URL_UPDATE fires after a new turn is scraped.
            // Guard here — no point prepending if sidebar is collapsed.
            if (!RelativeFind.isSidebarOpen(infiniteScroller)) return;

            const convContainer = infiniteScroller.querySelector(
                Selectors.Custom.SIDEBAR_CONV_CONTAINER,
            );

            // If we early returned on initial renderLocalHistorySidebar() call due to:
            // (records.length === 0)
            // we need to rebuild
            if (!convContainer) {
                renderLocalHistorySidebar(infiniteScroller);
                return;
            }

            // Else use the existing convContainer and just prepend the new live chat record
            const records = await Db.getRecentChatList(1, State.Session.email);
            const newRecord = records[0];
            if (!newRecord) return;

            const newItem = createSidebarItem(newRecord);
            if (newItem) convContainer.prepend(newItem);
        });

        Events.listen(Events.Type.APP_CHAT_RENAMED, (e) => {
            const { item, newTitle } =
                /** @type {CustomEvent<ChatRenamedEvent>} */ (e).detail;
            const titleEl = item.querySelector(".conversation-title");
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

            const convContainer = infiniteScroller.querySelector(
                Selectors.Custom.SIDEBAR_CONV_CONTAINER,
            );
            if (!convContainer) return;
            convContainer.prepend(item);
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
            // NOTE: BROADCAST_SYNC_CRUD is dispatched by menuActions.js (rename/pin/delete).
            // The individual event listeners (APP_CHAT_RENAMED, APP_CHAT_DELETED, etc.)
            // already handle those changes surgically, so we only need to handle the
            // cross-tab delete-while-viewing edge case here.
            if (data.mode === Events.Mode.BROADCAST_SYNC_CRUD) {
                if (data?.deletedUrl === State.Nav.currentViewUrl) {
                    Events.dispatch(Events.Type.APP_VIEW_SWITCH, {
                        mode: Events.Mode.RESET_TO_LIVE,
                        url: window.location.href,
                    });
                }
                return;
            }

            if (data.mode !== Events.Mode.BROADCAST_SYNC_HISTORY) return;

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
    if (records.length === 0) return;

    const fragment = createFragmentFromRecords(records);
    if (!fragment) {
        Logger.Sidebar.ERR_FRAGMENT_FAILED();
        return;
    }

    let convList = infiniteScroller.querySelector(
        Selectors.Gemini.SIDEBAR_CONVERSATION_LIST,
    );

    const nagBox = Find.nagBox();

    // Impure condition (convList will exist on subsequent calls)
    if (!convList) {
        // We create the whole missing block (Wrapper + List) in one go
        const shim = Utils.createElementFromTemplate(
            Templates.Sidebar.SHIMMED_CONVERSATION_LIST,
        );

        convList = shim.querySelector(
            Selectors.Gemini.SIDEBAR_CONVERSATION_LIST,
        );
        nagBox.insertAdjacentElement("beforebegin", shim);

        // TODO: this should be using a Selector
        nagBox.classList.add("glh-hidden-nag-box"); // hide, don't remove — activity observer uses presence as sentinel
    }

    // Now convList is either the native one or the one we just pulled out of the shim
    if (convList) {
        convList.appendChild(fragment);
    } else {
        Logger.Sidebar.WARN_NO_CONV_LIST();
    }
}

/**
 * Transforms database records into a UI component tree.
 * @param {ChatListRecord[]} records
 * @returns {DocumentFragment | null}
 */
function createFragmentFromRecords(records) {
    const fragment = document.createDocumentFragment();

    // 1. Create top-level structural components
    const header = Utils.createElementFromTemplate(Templates.Sidebar.HEADER);
    const convContainer = Utils.createElementFromTemplate(
        Templates.Sidebar.CONVERSATION_CONTAINER,
    );
    // THIS IS SO CLEAN!!!!!
    const glhIcon = Utils.createSvgElementFromTemplate(Templates.Icons.GLH_SVG);

    if (!header || !convContainer) {
        Logger.Sidebar.ERR_FRAGMENT_FAILED();
        return null;
    }

    // 2. Map records to element nodes
    const items = records
        .map((record) => createSidebarItem(record))
        .filter(Boolean);

    // 3. Assemble the tree
    convContainer.append(...items);
    header.prepend(glhIcon);
    fragment.append(header, convContainer);

    return fragment;
}

/**
 * Creates a single sidebar item element from a DB record.
 * @param {ChatListRecord} record
 * @returns {HTMLElement | null}
 */
function createSidebarItem(record) {
    const item = Utils.createElementFromTemplate(Templates.Sidebar.ITEM);

    const itemTitle = item.querySelector(".conversation-title"); // TODO: make selector for this
    if (itemTitle) itemTitle.textContent = record.title;

    item.setAttribute("data-glh-sidebar-url", record.url);

    // Mark the currently active chat as selected by default
    if (record.url === State.Nav.currentViewUrl) {
        const itemLink = item.querySelector("a");
        if (itemLink) itemLink.classList.add("glh-selected");
    }

    return item;
}

/**
 * Purges all extension-injected sidebar elements.
 * @returns {void}
 */
export function removeSidebarElements() {
    Utils.removeElementsByClass("glh-sidebar");
}

/**
 * Global click delegator for the sidebar scroller.
 * @param {Event} e
 * @returns {Promise<void>}
 */
async function handleSidebarClick(e) {
    if (!(e.target instanceof HTMLElement)) return;
    e.preventDefault();

    const menuBtn = e.target.closest(
        Selectors.Gemini.SIDEBAR_CONVERSATION_ACTIONS_MENU_BUTTON,
    );
    if (menuBtn instanceof HTMLElement) {
        Dialogs.sidebarActionMenu(menuBtn.parentElement); // why does this need the parent? We should just make the parent into a Selector in that case.
        return;
    }

    const item = e.target.closest("[data-glh-sidebar-url]");
    if (!(item instanceof HTMLElement)) return;

    const clickedUrl = item.getAttribute("data-glh-sidebar-url");
    if (!clickedUrl) {
        Logger.Sidebar.WARN_MISSING_URL();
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
        .querySelectorAll(Selectors.Custom.SIDEBAR_SELECTED)
        .forEach((el) => el.classList.remove("glh-selected"));

    if (!item) return;
    const itemLink = item.querySelector("a.conversation");

    if (itemLink) itemLink.classList.add("glh-selected");
}

/**
 * Finds a sidebar item by URL and marks it as selected.
 * @param {string} url
 * @returns {void}
 */
export function setSidebarItemAsSelectedByUrl(url) {
    const sidebarItem = document.querySelector(
        `${Selectors.Custom.SIDEBAR_ITEM}[data-glh-sidebar-url="${url}"]`,
    );
    if (!(sidebarItem instanceof HTMLElement)) {
        Logger.Sidebar.WARN_ITEM_NOT_FOUND(url);
        return;
    }
    setSidebarItemAsSelected(sidebarItem);
}
