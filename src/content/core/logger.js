/* core/logger.js */

const p = "Gemini Local History:";

export const Logger = {
    Sidebar: {
        LOG_INITIALIZED: () => console.log(`${p} initSidebar() initialized`),
        LOG_SIDEBAR_OPEN: () => console.log(`${p} Sidebar is open on init`),
        LOG_URL_UPDATE: () => console.log(`${p} APP_URL_UPDATE received`),
        LOG_BROADCAST_SYNC: () =>
            console.log(`${p} BROADCAST_SYNC_HISTORY — re-rendering sidebar`),
        LOG_SAME_URL: () => console.log(`${p} clickedUrl === currentViewUrl`),
        WARN_NO_CONV_LIST: () =>
            console.warn(`${p} <conversations-list> target not found.`),
        WARN_MISSING_URL: () =>
            console.warn(`${p} Sidebar item missing URL attribute.`),
        WARN_ITEM_NOT_FOUND: (url) =>
            console.warn(`${p} Sidebar item for URL "${url}" not found.`),
        ERR_INIT_FAILED: () =>
            console.error(
                `${p} Sidebar init failed - scroller is not an HTMLElement.`,
            ),
        ERR_FRAGMENT_FAILED: () =>
            console.error(
                `${p} Sidebar refresh aborted - failed to create fragment.`,
            ),
        ERR_TEMPLATE_FAILED: () =>
            console.error(`${p} Failed to create SHIMMED_CONVERSATION_LIST.`),
        ERR_BAD_ITEM: () =>
            console.error(
                `${p} Sidebar ITEM template returned non-HTMLElement.`,
            ),
    },
    Views: {
        LOG_INITIALIZED: () => console.log(`${p} initViews() initialized.`),
        LOG_ALREADY_WRAPPED: () =>
            console.log(`${p} chatHistory already wrapped.`),
        LOG_ARCHIVE_SWITCH: () => console.log(`${p} Archive view switch`),
        LOG_LIVE_SWITCH: () => console.log(`${p} Live view switch`),
        LOG_NOTEBOOK_ROUTE: () =>
            console.log(
                `${p} /notebooks/ route triggered. Destroying the wrapper DOM`,
            ),
        ERR_NO_LIVE_VIEW: () =>
            console.error(`${p} Failed to create liveView wrapper.`),
        ERR_NO_ARCHIVE_VIEW: () =>
            console.error(`${p} Failed to create archiveView wrapper.`),
        ERR_NO_PARENT: () =>
            console.error(`${p} chatHistory has no parent element.`),
        ERR_CLONE_FAILED: () =>
            console.error(`${p} Failed to clone chatHistory for archive.`),
        ERR_NO_URL: () =>
            console.error(`${p} Cannot swap to ARCHIVE without a URL.`),
        ERR_DB_FETCH_FAILED: () =>
            console.error(`${p} Failed to fetch {turns, styles} from DB`),
    },
    ScrapeTurn: {
        LOG_INITIALIZED: () => console.log(`${p} initScrapeTurn() initialized`),
        LOG_SAVED: () => console.log(`${p} Turn saved successfully.`),
        LOG_BARD_COMPLETION: (el) =>
            console.log(
                `${p} bardAvatar completion & passed processedTurns`,
                "turnContainer:",
                el,
            ),
        LOG_UNIQUE_URL: () =>
            console.log(`${p} Unique URL change event in scrapeAndSave`),
        LOG_DUPLICATE_SKIPPED: () =>
            console.log(
                `${p} Duplicate scrape skipped — same modelResponse element.`,
            ),
        WARN_BAD_SNAPSHOT: (snap) =>
            console.warn(`${p} turnSnapshot is not an HTMLElement.`, snap),
        WARN_MISSING_ELEMENTS: () =>
            console.warn(`${p} Missing turn elements inside turn snapshot.`),
        WARN_NOT_IN_DOM: () =>
            console.warn(
                `${p} turnContainer is not present in the DOM during scraping.`,
            ),
        ERR_SAVE_FAILED: (e) => console.error(`${p} Failed to save turn.`, e),
    },
    Search: {
        LOG_INITIALIZED: () => console.log(`${p} initSearch() initialized`),
        LOG_DOM_SETUP: () => console.log(`${p} Setting up local search DOM.`),
        LOG_CACHE_REFRESHED: (n) =>
            console.log(`${p} Refreshed chat cache with: ${n} chats.`),
        LOG_SYNC: () => console.log(`${p} Sync event. Re-hydrating cache.`),
        WARN_NO_CONTAINER: () => console.warn(`${p} searchContainer not found`),
        WARN_NO_INPUT: () => console.warn(`${p} searchInput not found`),
        ERR_CACHE_FAILED: (e) =>
            console.error(`${p} Failed to refresh cached chats`, e),
    },
    Observers: {
        LOG_VIEWS: () => console.log(`${p} Views Observer Initialized`),
        LOG_SIDEBAR: () => console.log(`${p} Sidebar Observer Initialized`),
        LOG_ACTIVITY: () => console.log(`${p} Activity Observer Initialized`),
        LOG_CLEANUP_APP: () => console.log(`${p} Cleanup app observers.`),
        LOG_CLEANUP_GLOBAL: () => console.log(`${p} Cleanup global observers.`),
        LOG_STYLE: () => console.log(`${p} Style Observer Initialized`),
        LOG_OVERLAY: () => console.log(`${p} Overlay Observer Initialized`),
        ERR_NO_LIVE_VIEW: () => console.error(`${p} Live view not found`),
    },
    Lifecycle: {
        LOG_INJECTED: (id) =>
            console.log(`${p} MANIFEST INJECTION SUCCESSFUL`, id),
        LOG_STARTING: () => console.log(`${p} Starting extension`),
        LOG_STARTED: () => console.log(`${p} Bootstrapped successfully.`),
        LOG_CLEANUP: () => console.log(`${p} Cleaning up extension`),
        LOG_BROWSER_REMOVED: () => console.log(`${p} Browser listener removed`),
        LOG_SPA_NAV: (url) => console.log(`${p} SPA Navigated to:`, url),
        LOG_STATUS_CHANGE: (s) => console.log(`${p} Status change detected`, s),
        LOG_ACTIVITY: (on) => console.log(`${p} Activity`, on ? "ON" : "OFF"),
        ERR_NO_EMAIL: () =>
            console.error(`${p} bootstrap failed - email not found.`),
        ERR_BOOTSTRAP: (e) => console.error(`${p} Bootstrap failed:`, e),
    },
    Router: {
        LOG_OUTSIDE_APP: (url) =>
            console.log(`${p} Outside /app. Navigating to ${url} first.`),
        ERR_NAV_FAILED: (e) =>
            console.error(`${p} Navigation to chat failed:`, e),
        LOG_APP_ROUTE_ENTERED: () => console.log(`${p} APP_ROUTE_ENTERED`),
        LOG_APP_ROUTE_EXIT: () => console.log(`${p} APP_ROUTE_EXIT`),
        LOG_NOTEBOOK_STATE_RESET: () =>
            console.log(`${p} Notebook state reset`),
        LOG_APP_DOM_DESTROYED: () => console.log(`${p} APP_DOM_DESTROYED`),
        LOG_SEARCH_ROUTE_ENTERED: () =>
            console.log(`${p} SEARCH_ROUTE_ENTERED`),
        LOG_SEARCH_ROUTE_EXIT: () => console.log(`${p} SEARCH_ROUTE_EXIT`),
        LOG_NOTEBOOK_ROUTE_ENTERED: () =>
            console.log(`${p} NOTEBOOK_ROUTE_ENTERED`),
        LOG_APP_ROUTE_INTERNAL: () =>
            console.log(`${p} Internal /app navigation detected`),
    },
    Dialogs: {
        WARN_MENU_ELEMENTS: () =>
            console.warn(
                `getActionMenuElements: failed to find all required elements.`,
            ),
        WARN_DELETE_ELEMENTS: () =>
            console.warn(
                `getDeleteDialogElements: failed to find all required elements.`,
            ),
        WARN_RENAME_ELEMENTS: () =>
            console.warn(
                `getRenameDialogElements: failed to find all required elements.`,
            ),
    },
    Styles: {
        WARN_EMPTY_CSS: () =>
            console.warn(`${p} injectArchiveStyles called with empty text.`),
        WARN_NO_ARCHIVE_STYLE: () =>
            console.warn(
                `${p} removeArchiveStyles() called but #archiveStyle not found.`,
            ),
        WARN_NO_INPUT: () =>
            console.warn(
                `${p} Could not find input-container or input-gradient to toggle.`,
            ),
        ERR_NO_LIVE_VIEW: () =>
            console.error(`${p} Styles: Live view not found`),
    },
    GlobalClick: {
        LOG_INITIALIZED: () =>
            console.log(`${p} GlobalClick listeners initialized.`),
        LOG_CLICKED_TARGET: () =>
            console.log(`${p} globalClick.js clicked target.`),
    },
    NotebookScraper: {
        LOG_TITLE_CAPTURED: (title) =>
            console.log(`${p} Notebook title captured: "${title}"`),
        WARN_TITLE_NOT_FOUND: () =>
            console.warn(
                `${p} [data-test-id="project-name"] not found on notebook setup page.`,
            ),
    },
    MenuActions: {
        LOG_CHAT_DELETED: () => console.log(`${p} Chat Deleted`),
        LOG_CHAT_PINNED: (newPinnedState) =>
            console.log(`${p} Chat ${newPinnedState ? "Pinned" : "Unpinned"}`),
        LOG_CHAT_RENAMED: (newTitle) =>
            console.log(`${p} Chat renamed to ${newTitle}`),

        WARN_CHAT_DELETED: (url) =>
            console.log(`${p} Failed to delete chat: ${url}`),
        WARN_CHAT_PINNED: (url) =>
            console.log(`${p}  Failed to pin chat: ${url}`),
        WARN_CHAT_RENAMED: (url) =>
            console.log(`${p} Failed to rename chat: ${url}`),
    },
    Debug: (m) =>
        console.log(
            "%cDEBUG",
            "background: #2196f3; color: #fff; padding: 2px 5px; border-radius: 3px;",
            m,
        ),
};
