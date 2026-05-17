/* sidebar.js */
import * as Db from "content/db.js";
import * as Events from "content/core/customEvents.js";
import * as Templates from "content/core/templates.js";
import * as RelativeFind from "content/dom/relativeFinder.js";
import * as Find from "content/dom/finder.js";
import * as Utils from "content/core/utils.js";
import * as Selectors from "content/core/selectors.js";
import * as Styles from "content/dom/viewStyles.js";
import * as Dialogs from "content/modules/dialogs.js";
import { State } from "content/core/state.js";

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
            refreshLocalHistorySidebar(infiniteScroller);
        }
        State.initialSidebarOpen = true;
    }

    if (!State.sidebarInitialized) {
        /* ------- Sidebar Event Listeners ------- */
        Events.listen(Events.Type.APP_URL_UPDATE, async () => {
            console.log("APP_URL_UPDATE");

            // Get the new live chat record
            const records = await Db.getRecentChatList(1, State.email);
            const newRecord = records[0];
            if (!newRecord) return;

            const convContainer = infiniteScroller.querySelector(
                ".conversations-container", // NOTE: should prob make a find fn for this
            );
            if (!convContainer) return;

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
                ".conversations-container", // TODO: ^^ find fn refactor
            );
            if (!convContainer) return;

            convContainer.prepend(item);
        });
        Events.listen(Events.Type.APP_CHAT_UNPINNED, () => {
            // This is needed because the unpinned item could be in or out of the sidebar after this.
            // We don't care, so just reset
            refreshLocalHistorySidebar(infiniteScroller);
        });
        Events.listen(Events.Type.DOM_SIDEBAR_OPENED, () => {
            refreshLocalHistorySidebar(infiniteScroller);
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
                    refreshLocalHistorySidebar(infiniteScroller);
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
export async function refreshLocalHistorySidebar(infiniteScroller) {
    removeSidebarElements();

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
    if (nagBox) {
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

    if (State.clickedUrlLock) return;
    State.clickedUrlLock = true;

    const item = e.target.closest("[data-glh-sidebar-url]");
    if (!(item instanceof HTMLElement)) {
        State.clickedUrlLock = false;
        return;
    }

    const clickedUrl = item.getAttribute("data-glh-sidebar-url");
    if (!clickedUrl) {
        console.warn(
            "Gemini Local History: Sidebar item missing URL attribute.",
        );
        State.clickedUrlLock = false;
        return;
    }

    setSidebarItemAsSelected(item); // this is purposefully before the clickedUrl guard.

    // Guard: Prevent re-rendering what we're already looking at
    if (clickedUrl === State.currentViewUrl) {
        console.log("ClickedUrl === State.currentViewUrl");
        State.clickedUrlLock = false;
        return;
    }

    const onApp = window.location.href.includes("/app");

    if (!onApp) {
        // This is so we don't lose our liveView chat URL
        const url = clickedUrl === State.liveViewUrl ? clickedUrl : "/app";

        console.log(
            `Gemini Local History: Outside /app. Navigating to ${url} first.`,
        );

        Styles.toggleSidenavFlicker(true);

        history.pushState(null, "", url);
        window.dispatchEvent(new Event("popstate"));

        // Wait for observers to re-init and wrap the newly rendered chat stage
        const pollForArchive = () => document.getElementById("archiveView");
        const { promise } = await Utils.waitForElement(pollForArchive, 100);
        await promise;
    }

    const mode =
        clickedUrl === State.liveViewUrl
            ? Events.Mode.LIVE
            : Events.Mode.ARCHIVE;

    Events.dispatch(
        Events.Type.APP_VIEW_SWITCH,
        /** @type {import("content/modules/views.js").ViewSwitchEvent} */
        { mode, url: clickedUrl },
    );
    // NOTE: we unlock in views.js handleViewSwitch() to avoid race condition here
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
