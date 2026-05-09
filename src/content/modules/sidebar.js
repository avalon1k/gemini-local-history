/* sidebar.js */
import * as Db from "content/db.js";
import * as Events from "content/core/customEvents.js";
import * as Templates from "content/core/templates.js";
import * as RelativeFind from "content/dom/relativeFinder.js";
import * as Find from "content/dom/finder.js";
import * as Utils from "content/core/utils.js";
import * as Selectors from "content/core/selectors.js";
import * as Styles from "content/dom/viewStyles.js";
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

    if (!State.sidebarInitialized) {
        // Initial check: if sidebar is already open
        if (RelativeFind.isSidebarOpen(infiniteScroller)) {
            console.log("SIDEBAR INITIAL CHECK isSidebarOpen");
            refreshLocalHistorySidebar(infiniteScroller);
        }

        /* ------- Sidebar Event Listeners ------- */
        Events.listen(Events.Type.APP_URL_UPDATE, () => {
            console.log("APP_URL_UPDATE");
            /* TODO:
             * make the new chat ease-in into the sidebar, instead of just refreshing it.
             * idk how to do it. Logics gonna be messy.
             */
            refreshLocalHistorySidebar(infiniteScroller);
        });
        Events.listen(Events.Type.DOM_SIDEBAR_OPENED, () => {
            console.log("SIDEBAR DOM_SIDEBAR_OPENED");
            refreshLocalHistorySidebar(infiniteScroller);
        });
        Events.listen(Events.Type.DOM_SIDEBAR_CLOSED, () => {
            console.log("SIDEBAR DOM_SIDEBAR_CLOSED");
            removeSidebarElements(); // defensive (dupe guard)
        });
        Events.listen(Events.Type.APP_NAVIGATE_AWAY_FROM_APP, () => {
            console.log("SIDEBAR APP_CLEAR_SIDEBAR_SELECTION");
            setSidebarItemAsSelected(null); // this is safe.
        });

        // Sync from other tabs
        Events.onBroadcast((data) => {
            if (data.mode === Events.Mode.BROADCAST_SYNC_HISTORY) {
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

    console.log("Gemini Local History: Sidebar logic initialized.");
}

/**
 * The primary render engine for the local history section.
 * Using a "Label and Purge" strategy: everything we create gets the .glh-sidebar class.
 *
 * @param {HTMLElement} infiniteScroller - The native Gemini scroller element.
 */
export async function refreshLocalHistorySidebar(infiniteScroller) {
    // TODO: this is failing on case:
    // Initial page load is /personalization-settings -> open sidebar
    // This is because we don't call our initObservers() (which inits sidebar) anymore on non-app initial urls.
    removeSidebarElements();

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

    const nagBox = infiniteScroller.querySelector(
        Selectors.Gemini.SIDEBAR_NAG_BOX,
    );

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
            nagBox.remove();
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
    document.querySelectorAll(".glh-sidebar").forEach((n) => n.remove());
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
        initItemActionMenu(menuBtnContainer);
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

    // Guard: Prevent re-rendering what we're already looking at
    if (clickedUrl === State.currentViewUrl) {
        console.log(
            "clickedUrl: ",
            clickedUrl,
            "State.currentViewUrl: ",
            State.currentViewUrl,
        );
        console.log("ClickedUrl === State.currentViewUrl");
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
}

/**
 * Creates a fragment of the item action menu
 * @param {HTMLElement} menuBtnContainer - The container of the button that triggered the menu
 */
function initItemActionMenu(menuBtnContainer) {
    const rect = menuBtnContainer.getBoundingClientRect();

    const fragment = Utils.createFragmentFromTemplate(
        Templates.Sidebar.ITEM_MENU,
    );

    // 1. Grab references while in the fragment
    const boundingBox = fragment.querySelector(
        Selectors.Gemini.OVERLAY_CDK_OVERLAY_CONNECTED_POSITION_BOUNDING_BOX,
    );
    const backdrop = fragment.querySelector(
        Selectors.Gemini.OVERLAY_CDK_OVERLAY_BACKDROP,
    );
    const menuPanel = fragment.querySelector(
        Selectors.Gemini.OVERLAY_MAT_MDC_MENU_PANEL,
    );
    if (
        !(menuPanel instanceof HTMLElement) ||
        !(backdrop instanceof HTMLElement) ||
        !(boundingBox instanceof HTMLElement)
    ) {
        console.warn(
            `Failed to find menu items in initItemActionMenu: ${menuPanel}, ${backdrop}, ${backdrop}`,
        );
        return;
    }

    // 2. Style the Bounding Box
    if (boundingBox instanceof HTMLElement) {
        Object.assign(boundingBox.style, {
            position: "fixed",
            inset: "0",
            top: `${rect.top}px`,
            left: `${rect.right + 8}px`,
            width: "auto",
            height: "auto",
            zIndex: "1000",
            display: "flex",
        });
    }
    /* TODO:
     * refactor all listeners to be individual functions. (take the logic out of here)
     * them just use their callback here.
     */

    // 3. Define the Cleanup Function
    const closeMenu = () => {
        document.removeEventListener("keydown", handleEsc);
        overlayContainer.innerHTML = "";
    };

    /** @param {KeyboardEvent}e */
    const handleEsc = (e) => {
        if (e.key === "Escape") closeMenu();
    };

    // 4. Attach Listeners
    backdrop?.addEventListener("click", closeMenu);

    // Handle Menu Item Clicks (Event Delegation)
    menuPanel?.addEventListener("click", (e) => {
        if (!(e.target instanceof HTMLElement)) return;

        const actionBtn = e.target.closest(
            Selectors.Gemini.OVERLAY_MAT_MDC_MENU_ITEM,
        );
        if (!actionBtn) return;

        const actionId = actionBtn.getAttribute("data-test-id");
        console.log(`Action triggered: ${actionId}`);

        const item = RelativeFind.sidebarItem(menuBtnContainer);
        console.log(item);
        const url = item.getAttribute("data-glh-sidebar-url");

        switch (actionId) {
            case "download-button":
                downloadItem(url);
                break;
            case "pin-button":
                pinItem(url);
                break;
            case "rename-button":
                renameItem(url);
                break;
            case "delete-button":
                deleteItem(url);
                break;
            default:
                return;
        }
        closeMenu(); // maybe move this up before the switch?
    });

    // Handle Escape key
    document.addEventListener("keydown", handleEsc);

    const overlayContainer = Find.overlayContainer();
    if (!(overlayContainer instanceof HTMLElement)) return;
    overlayContainer.innerHTML = "";
    overlayContainer.appendChild(fragment);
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
 * Trigger the download process for a specific chat.
 * @param {string} url
 * @returns {void}
 */
function downloadItem(url) {}

/**
 * Pins a specific chat to the top of the list.
 * @param {string} url
 * @returns {void}
 */
function pinItem(url) {}

/**
 * Renames a specific chat.
 * @param {string} url
 * @returns {void}
 */
function renameItem(url) {}

/**
 * Deletes a specific chat from the database and UI.
 * @param {string} url
 * @returns {void}
 */
function deleteItem(url) {
    // The Database Purge: Remove the entry from IndexedDB.
    //
    // The UI Cleanup: Remove the sidebar item from the DOM (or re-render the sidebar).
    //
    // The "Active View" Check: This is the most important for UX. If a user deletes the chat they are currently looking at, you should probably:
    //
    //     Switch the view back to Live mode.
}
