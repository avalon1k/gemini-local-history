/* core/state.js */

/**
 * Global persistent state, namespaced by concern.
 * This is the single source of truth ONLY for cross-module shared state.
 * Private per-module flags live at file scope in their respective modules.
 */
export const State = {
    // ── Session ─────────────────────────────────────────────────────────
    // Set once at bootstrap. Read by scraping, sidebar, search, and customEvents.
    Session: {
        email: "",
        instanceId: Math.random().toString(36).substr(2, 9),
    },

    // ── Navigation ──────────────────────────────────────────────────────
    // Read/written by router, views, scrapeTurn, newChat, sidebar, menuActions, search.
    Nav: {
        /** The URL currently displayed (live, archive, or non-app route). */
        currentViewUrl: "",

        /** The last known live /app chat URL. Used to restore live view. */
        liveViewUrl: "",

        /**
         * Tracks unique URLs seen during turn scraping.
         * Used to gate APP_URL_UPDATE dispatches.
         */
        uniqueUrls: new Set([window.location.href]),

        /**
         * Prevents sidebar double-click from firing a second navigation
         * while the first is still async-rendering.
         *
         * NOTE: Set in router.js::navigateToChat(). Released in
         * views.js::handleViewSwitch() after the full render chain
         * completes. This intentional cross-module coupling is inherent
         * to the event-driven architecture — the lock must span the
         * async APP_VIEW_SWITCH dispatch boundary.
         */
        navigatingToChat: false,

        /**
         * Used to disregard internal history.pushState() events in router.js.
         * We guard this at the top of router.js. If true -> early return.
         * Removes cognitive overload of perfectly managing fall-through conditions in router.js
         */
        ignoreHistoryState: false,
    },

    // ── Scraping ────────────────────────────────────────────────────────
    // Written by styleScraper.js; read by views.js::switchToArchive().
    Scrape: {
        /**
         * All style hashes seen in this browser session (never reset).
         * Used by getArchiveData() to skip re-injecting DOM-resident styles.
         * @type {Set<string>}
         */
        knownHashes: new Set(),

        /**
         * Tracks sheets already processed in styleScraper.js.
         * Clear this on chat deletion to force re-sweeping.
         * @type {Set<CSSStyleSheet>}
         */
        processedSheets: new Set(),
    },

    // ── Observer Lifecycle ──────────────────────────────────────────────
    // Set/cleared by observers/index.js; checked by router and lifecycle.
    Observers: {
        appActive: false,
        globalActive: false,
    },

    // ── Search ──────────────────────────────────────────────────────────
    Search: {
        active: false,
    },

    // ── Sidebar ─────────────────────────────────────────────────────────
    // Written by sidebar.js and detector.js; read by both + lifecycle.js.
    Sidebar: {
        /**
         * Last known sidebar open/closed state.
         * null = unknown (before first toggle observed).
         */
        isOpen: null,
    },

    // ── Notebooks ──────────────────────────────────────────────────
    // Written by scrapers/notebookScraper.js and modules/scrapeTurn.js.
    Notebooks: {
        /**
         * Title captured from [data-test-id="project-name"] on /notebook/<hash>.
         * Set by notebookScraper on NOTEBOOK_ROUTE_ENTERED.
         *
         * Used as a signal to determine if the chat is a notebook chat.
         * Reset on "New Chat" or delete routes.
         * @type {string}
         */
        title: "",

        /**
         * Whether the current chat is a notebook chat.
         * `title` is only reset on "New Chat" or delete routes.
         * @returns {boolean}
         */
        get isActive() {
            return Boolean(this.title);
        },
    },
};
