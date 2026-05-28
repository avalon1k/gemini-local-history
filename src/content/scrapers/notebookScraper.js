/* scrapers/notebookScraper.js */
import * as Events from "content/core/events.js";
import * as Find from "content/dom/finder.js";
import * as Utils from "content/core/utils.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

/**
 * NOTE: currently unused (this is for potential future features)
 * 
 * Sets up the NOTEBOOK_ROUTE_ENTERED listener.
 * Scrapes the notebook title from the DOM and stores it in State.Notebooks.pendingTitle.
 * No NOTEBOOK_ROUTE_EXIT or cleanupGroup needed — there is no filescope state to tear down.
 * pendingTitle and activeUrl live in State and are managed by their consumers.
 * @returns {void}
 */
export function setupListeners() {
    Events.listenGroup("GLOBAL", Events.Type.NOTEBOOK_ROUTE_ENTERED, async () => {
        // Pass the GLOBAL group signal so the await is aborted
        // if the extension is torn down while waitForElement is still pending.
        const signal = Events.getGroupSignal("GLOBAL");

        const el = await Utils.waitForElement(Find.notebookTitle, 100, signal);
        if (!el) {
            Logger.NotebookScraper.WARN_TITLE_NOT_FOUND();
            return;
        }

        State.Notebooks.pendingTitle = el.textContent.trim();
        Logger.NotebookScraper.LOG_TITLE_CAPTURED(State.Notebooks.pendingTitle);
    });
}
