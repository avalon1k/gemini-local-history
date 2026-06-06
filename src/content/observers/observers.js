/* observers/observers.js */
import * as Events from "content/core/events.js";
import * as App from "content/observers/app.js";
import * as Global from "content/observers/global.js";
import * as Activity from "content/observers/activity.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

/**
 * @returns {void}
 */
export function setupListeners() {
    Events.listenGroup("GLOBAL", Events.Type.APP_ROUTE_ENTERED, () =>
        initApp(),
    );
    Events.listenGroup("GLOBAL", Events.Type.APP_DOM_DESTROYED, () =>
        cleanupApp(),
    );

    initGlobal();
}

/**
 * Initializes observers for the Chat Stage (Scraping, Views, Turns).
 * Only intended to run on /app routes.
 * @returns {Promise<void>}
 */
export async function initApp() {
    // Defensive
    if (State.Observers.appActive) return;
    State.Observers.appActive = true;

    App.chatStageObserver();
}

/**
 * Initializes observers for persistent UI components (Sidebar, Overlays, Styles).
 * These run on ALL Gemini routes.
 * @returns {Promise<void>}
 */
export async function initGlobal() {
    // Defensive
    if (State.Observers.globalActive) return;
    State.Observers.globalActive = true;

    Global.styleObserver();

    const scroller = await Global.sidebarObserver();
    Global.sidebarResizeObserver(scroller);
}

/**
 * Initializes the activity status observer.
 * This observer runs 24/7 to detect activity status changes and is intentionally never cleaned up.
 * @returns {void}
 */
export function initActivity() {
    Activity.activityObserver();
}

/**
 * Tears down app observers and resets related state.
 * @returns {void}
 */
function cleanupApp() {
    Logger.Observers.LOG_CLEANUP_APP();
    Events.cleanupGroup("APP");
    State.Observers.appActive = false;
}

/**
 * Tears down global observers and resets related state.
 * @returns {void}
 */
function cleanupGlobal() {
    Logger.Observers.LOG_CLEANUP_GLOBAL();
    Events.cleanupGroup("GLOBAL");
    Events.cleanupGroup("SIDEBAR");
    State.Observers.globalActive = false;
}

/**
 * Tears down all observers and resets related state.
 * @returns {void}
 */
export function cleanup() {
    cleanupApp();
    cleanupGlobal();
}
