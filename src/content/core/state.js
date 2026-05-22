/* core/state.js */

/**
 * Global persistent state, namespaced by concern.
 * This is the single source of truth for all cross-module state.
 * Keeping everything here provides a complete overview of app-wide
 * persistent state, even for flags only one module reads.
 */
export const State = {
    // ── Session ─────────────────────────────────────────────────────────
    // Set once at bootstrap. Never reset across extension restart cycles.
    Session: {
        email: "",
        instanceId: Math.random().toString(36).substr(2, 9),
    },

    // ── Navigation ──────────────────────────────────────────────────────
    Nav: {
        /** The URL currently displayed (live, archive, or non-app route). */
        currentViewUrl: "",

        /** The last known live /app chat URL. Used to restore live view. */
        liveViewUrl: "",

        /**
         * Tracks unique URLs seen during turn scraping.
         * Used to gate APP_URL_UPDATE dispatches.
         */
        browserUrl: new Set([window.location.href]),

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
        navigating: false,
    },

    // ── Scraping ────────────────────────────────────────────────────────
    Scrape: {
        /**
         * Persistent StyleController instance. Created once in initGlobalObservers().
         * Owns processedSheets and knownHashes internally.
         * @type {import("content/core/styleController.js").StyleController | null}
         */
        styleController: null,

        /**
         * Guards activityStatus() against re-entrancy during the async
         * browser.storage read/write in detector.js.
         */
        activityStatusLock: false,

        /** One-time init guard for scrapeTurn.js listener registration. */
        initialized: false,
    },

    // ── Observer Lifecycle ──────────────────────────────────────────────
    Observers: {
        appActive: false,
        globalActive: false,

        /**
         * Cleanup callbacks for app-scoped observers (waitForElement stops,
         * watchElement stops). Called by cleanupAppObservers().
         */
        appCleanup: [],

        /**
         * Cleanup callbacks for global observers (sidebar, overlays).
         * Called by cleanupGlobalObservers().
         */
        globalCleanup: [],
    },

    // ── Lifecycle ───────────────────────────────────────────────────────
    Lifecycle: {
        /**
         * Reference to the browser.runtime.onMessage listener.
         * Stored here so removeBrowserListener() can deregister it.
         */
        browserListener: null,
    },

    // ── Sidebar ─────────────────────────────────────────────────────────
    Sidebar: {
        /**
         * Last known sidebar open/closed state.
         * null = unknown (before first toggle observed).
         * NOTE: Only tracks *subsequent* toggles, not the initial state.
         */
        isOpen: null,

        /** One-time init guard for sidebar.js listener registration. */
        initialized: false,
    },

    // ── Views ────────────────────────────────────────────────────────────
    Views: {
        /**
         * References to the injected view wrapper elements.
         * Set by views.js::initViews(). Null until first /app init.
         * @type {import("content/modules/views.js").Refs | null}
         */
        refs: null,

        /** One-time init guard for views.js listener registration. */
        initialized: false,
    },

    // ── Search ───────────────────────────────────────────────────────────
    Search: {
        /** One-time init guard for search.js listener registration. */
        initialized: false,
    },

    // ── New Chat ────────────────────────────────────────────────────────
    NewChat: {
        /** One-time init guard for newChat.js listener registration. */
        initialized: false,

        /**
         * Tracks confirm buttons that have already been processed to avoid
         * attaching duplicate listeners.
         * @type {WeakSet<HTMLElement>}
         */
        processedConfirmButtons: new WeakSet(),
    },

    // NOTE: Modules do NOT clean up their internal event listeners on
    // cleanupGlobalObservers() / cleanupAppObservers(). The `initialized`
    // flags above are the dedup guards preventing duplicate listener
    // registration across extension restart cycles (e.g. activity OFF → ON → OFF).
    //
    // If full listener cleanup is ever implemented per-module, these flags
    // become unnecessary and can be removed.
};
