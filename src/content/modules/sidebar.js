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

// TODO: I can remove a lot of redundant instanceof guards from here.

/**
 * @typedef {Object} ChatListRecord
 * @property {string} title
 * @property {string} url
 */

/**
 * Bootstraps the sidebar extension logic
 * @param {HTMLElement} infiniteScroller
 * @returns {void}
 */
export function initSidebar(infiniteScroller) {
    if (!(infiniteScroller instanceof HTMLElement)) {
        console.error(
            "Gemini Local History: Sidebar initialization failed - scroller is not an HTMLElement.",
        );
        return;
    }

    // Separate flag needed for activity OFF -> ON -> OFF
    // This solves UI flicker on /app route -> non-app with sidebar open
    if (!State.initialSidebarOpen) {
        // Initial check: if sidebar is already open
        if (RelativeFind.isSidebarOpen(infiniteScroller)) {
            console.log("Gemini Local History: Sidebar is open");
            renderLocalHistorySidebar(infiniteScroller);
        }
        State.initialSidebarOpen = true;
    }

    if (!State.sidebarInitialized) {
        /* ------- Sidebar Event Listeners ------- */
        Events.listen(Events.Type.APP_URL_UPDATE, async () => {
            // TODO: this is not working anymore.
            // I have to close/open sidebar for live chat to show up in the sidebar

            console.log("APP_URL_UPDATE");

            if (!RelativeFind.isSidebarOpen(infiniteScroller)) return; // TODO: I should probably be guarding this on every sidebar listener

            const convContainer = infiniteScroller.querySelector(
                Selectors.Gemini.SIDEBAR_CONVERSATIONS_CONTAINER,
            );
            // If we early returned on initial renderLocalHistorySidebar() call due to:
            // (records.length === 0)
            // we need to rebuild
            if (!convContainer) {
                console.log("Gemini Local History: !convContainer");
                renderLocalHistorySidebar(infiniteScroller);
                return;
            }
            console.log("Gemini Local History: convContainer exists");

            // Else use the existing convContainer and just prepend the new live chat record
            const records = await Db.getRecentChatList(1, State.email);
            const newRecord = records[0];
            if (!newRecord) return;

            const newItem = createSidebarItem(newRecord);
            if (newItem) convContainer.prepend(newItem);
        });
        Events.listen(Events.Type.APP_CHAT_RENAMED, (e) => {
            const { item, newTitle } = /** @type {CustomEvent} */ (e).detail;
            if (!(item instanceof HTMLElement)) return; // TODO: I really need to work out a JSDoc system, with explicit payloads. This guard is only for ts_ls. It is redundant

            const titleEl = item.querySelector(".conversation-title");
            if (titleEl) titleEl.textContent = newTitle;
        });
        Events.listen(Events.Type.APP_CHAT_DELETED, (e) => {
            const { item } = /** @type {CustomEvent} */ (e).detail;
            if (!(item instanceof HTMLElement)) return; // TODO: ^^ same thing here

            item.remove();
        });
        Events.listen(Events.Type.APP_CHAT_PINNED, (e) => {
            const { item } = /** @type {CustomEvent} */ (e).detail;
            if (!(item instanceof HTMLElement)) return; // TODO: ^^ same

            // move item from here to top
            item.remove();

            const convContainer = infiniteScroller.querySelector(
                "#conversations-list-0", // TODO: ^^ find fn refactor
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
            removeSidebarElements(); // defensive (dupe guard)
        });
        Events.listen(Events.Type.APP_NAVIGATE_AWAY_FROM_APP, () => {
            setSidebarItemAsSelected(null); // this is safe.
        });
        // Sync from other tabs TODO: (customEvents footgun)
        Events.onBroadcast((data) => {
            // NOTE: this guard is defensive for now.
            if (data.mode === Events.Mode.BROADCAST_SYNC_HISTORY) {
                if (data?.deletedUrl === State.currentViewUrl) {
                    Events.dispatch(Events.Type.APP_VIEW_SWITCH, {
                        mode: Events.Mode.RESET_TO_LIVE,
                        url: window.location.href, // safe because deleted urls can't exist anymore (meaning, sidebar won't find them anyways)
                    });
                }

                // TODO: this should use the get last chat method above ^^ (refactor that into a fn)
                //
                // Only try and render the new live view chat if sidebar is open
                if (RelativeFind.isSidebarOpen(infiniteScroller)) {
                    console.log("SIDEBAR BROADCAST_SYNC_HISTORY");
                    renderLocalHistorySidebar(infiniteScroller);
                }
            }
        });
        // Sidebar item clicks
        infiniteScroller.addEventListener("click", handleSidebarClick);

        State.sidebarInitialized = true;
    }

    console.log("Gemini Local History: initSidebar() initialized");
}

/**
 * The primary render engine for the local history section.
 * Using a "Label and Purge" strategy: everything we create gets the .glh-sidebar class.
 *
 * @param {HTMLElement} infiniteScroller - The native Gemini scroller element.
 */
export async function renderLocalHistorySidebar(infiniteScroller) {
    removeSidebarElements();

    // TODO: this should remove the nagBox and insert header, convList, and GLH SVG when there are no chats.

    // TODO: Check if a sidebar item with data-glh-sidebar-url already exists in the sidebar. If it does, update its title or pin class inline, instead of replacing it.

    /* TODO:
     * eventually this needs to be dynamic. Meaning, more records and items are fetched as you scroll.
     * this is hardcoded at 25.
     */
    const records = await Db.getRecentChatList(25, State.email);
    if (records.length === 0) return;

    const fragment = createFragmentFromRecords(records);
    if (!fragment) {
        console.error(
            "Gemini Local History: Sidebar refresh aborted - failed to create fragment.",
        );
        return;
    }

    // Try to find the native Gemini list
    let convList = infiniteScroller.querySelector(
        Selectors.Gemini.SIDEBAR_CONVERSATION_LIST,
    );

    const nagBox = Find.nagBox();

    // Impure condition (convList will exist on subsequent toggles)
    if (!convList) {
        // We create the whole missing block (Wrapper + List) in one go
        const shim = Utils.createElementFromTemplate(
            Templates.Sidebar.SHIMMED_CONVERSATION_LIST,
        );

        if (shim instanceof HTMLElement) {
            convList = shim.querySelector(
                Selectors.Gemini.SIDEBAR_CONVERSATION_LIST,
            );
            nagBox.insertAdjacentElement("beforebegin", shim);
            nagBox.classList.add("glh-hidden-nag-box"); // hide, don't remove — activity observer uses presence as sentinel
        } else {
            console.error(
                "Gemini Local History: Failed to create SHIMMED_CONVERSATION_LIST.",
            );
        }
    }

    // Now convList is either the native one or the one we just pulled out of the shim
    if (convList instanceof HTMLElement) {
        convList.appendChild(fragment);
    } else {
        console.warn(
            "Gemini Local History: <conversation-list> target not found.",
        );
    }
}

/**
 * Helper: Transforms database records into a UI component tree.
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
        console.error(
            "Gemini Local History: Sidebar structural templates failed.",
        );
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
 * Helper: to keep the main createFragmentFromRecords loop readable.
 * @param {ChatListRecord} record
 * @returns {HTMLElement | null}
 */
function createSidebarItem(record) {
    const item = Utils.createElementFromTemplate(Templates.Sidebar.ITEM);

    if (!(item instanceof HTMLElement)) {
        console.error(
            "Gemini Local History: Sidebar ITEM template returned non-HTMLElement",
        );
        return null;
    }

    const itemTitle = item.querySelector(".conversation-title");

    if (itemTitle) itemTitle.textContent = record.title;

    item.setAttribute("data-glh-sidebar-url", record.url);

    // SHOW LIVE VIEW AS SELECTED BY DEFAULT
    if (record.url === State.currentViewUrl) {
        const itemLink = item.querySelector("a");
        if (itemLink) itemLink.classList.add("glh-selected");
    }

    return item;
}

/**
 * Purges all extension-injected sidebar elements
 * Simple and robust: if it has the class, it goes.
 * @returns {void}
 */
export function removeSidebarElements() {
    Utils.removeElementsByClass("glh-sidebar");
}

/**
 * Global click delegator for the sidebar scroller.
 * Dispatches a 'glh-view-switch' event to update the current view
 * depending on the item clicked.
 *
 * @param {Event} e - The click event object.
 */
async function handleSidebarClick(e) {
    if (!(e.target instanceof HTMLElement)) return;
    e.preventDefault();

    const menuBtn = e.target.closest(
        Selectors.Gemini.SIDEBAR_CONVERSATION_ACTIONS_MENU_BUTTON,
    );
    if (menuBtn instanceof HTMLElement) {
        const menuBtnContainer = menuBtn.parentElement;
        Dialogs.sidebarActionMenu(menuBtnContainer);
        return;
    }

    const item = e.target.closest("[data-glh-sidebar-url]");
    if (!(item instanceof HTMLElement)) return;

    const clickedUrl = item.getAttribute("data-glh-sidebar-url");
    if (!clickedUrl) {
        console.warn(
            "Gemini Local History: Sidebar item missing URL attribute.",
        );
        return;
    }

    setSidebarItemAsSelected(item); // this is purposefully before the clickedUrl guard.

    await navigateToChat(clickedUrl);
}

/**
 * Manages the visual 'selected' state in the UI.
 * Ensures only one history item is highlighted at a time.
 * @param {HTMLElement|null} item - The history item element to be highlighted.
 */
export function setSidebarItemAsSelected(item) {
    // Remove highlight from whichever items currently have it
    document
        .querySelectorAll(".glh-selected")
        .forEach((el) => el.classList.remove("glh-selected"));

    if (!(item instanceof HTMLElement)) return;
    const itemLink = item.querySelector("a.conversation");

    // Add highlight to the new item if one was provided
    if (itemLink) itemLink.classList.add("glh-selected");
}

/**
 * @param {string} url
 * @returns {void}
 */
export function setSidebarItemAsSelectedByUrl(url) {
    const sidebarItem = document.querySelector(
        `glh-sidebar[data-glh-sidebar-url="${url}"]`,
    );
    if (!(sidebarItem instanceof HTMLElement)) {
        console.warn(
            `Gemini Local History: Sidebar item for URL "${url}" not found.`,
        );
        return;
    }
    setSidebarItemAsSelected(sidebarItem);
}
