/* state.js */

/**
 * @typedef {Object} State
 * @property {Set} processedTurns
 * @property {Set} processedConfirmButtons
 * @property {string} previousClickedUrl
 * @property {string} email
 * @property {boolean} sidebarInitialized
 * @property {boolean} scrapeTurnInitialized
 * @property {boolean} newChatInitialized
 */

/**
 * Global mutable state shared across modules.
 */
export const State = {
    // NOTE: all 3 of these are never reset. Resetting them from newChat.js caused dupe records (still don't know why). It is safe to keep them. No dupes when I keep them.
    processedTurns: new Set(),
    processedConfirmButtons: new Set(),
    processedSheets: new Set(),

    // Tracks the current URL that we see.
    // Includes urls from: liveView, archiveView, and non-app routes
    currentViewUrl: "",

    // Email found in the google profile picture aria-label
    email: "",

    // Tracking flags for one-time initialization of modules
    sidebarInitialized: false,
    initialSidebarOpen: false,
    scrapeTurnInitialized: false,
    newChatInitialized: false,
    viewsInitialized: false,
    searchInitialized: false,

    // Stores references to #liveView and #archiveView wrappers
    viewRefs: null,

    // Tracks unique urls found when scraping turn completion.
    // (used to determine when to send APP_URL_UPDATE events)
    browserUrl: new Set([window.location.href]),

    /** The last known live URL in the app, used to restore the view when switching back from an archive. */
    liveViewUrl: "",

    // debug (ignore)
    instanceId: Math.random().toString(36).substr(2, 9),

    // Tracks whether observers are currently active (avoids duplicates)
    appObserversActive: false,
    globalObserversActive: false,

    // Stores refs to cleanup callback function from observers.js
    appCleanup: [],
    globalCleanup: [],

    // TODO: JSDocs here
    browserListener: null,

    activityStatusLock: false,
    clickedUrlLock: false,

    // NOTE: This ONLY tracks subsequent sidebar toggles (does not tell you initial state)
    sidebarOpen: null, // Tracks last known sidebar state to avoid dupe dispatches
};
