/* scrapers/notebookScraper.js */
import * as Events from "content/core/events.js";
import * as Find from "content/dom/finder.js";
import * as Utils from "content/core/utils.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

/**
 * NOTE: For now, title is only used as a signal in scrapeTurn.js:98
 * we do not use the notebook title for anything.
 *
 * NOTE: no need for NOTEBOOK_ROUTE_EXIT as we do not have anything to cleanup
 * No signals are necessary.
 *
 * NOTEBOOK_ROUTE_ENTERED → polls for title → State.Notebooks.pendingTitle
 *                        → uses NOTEBOOK signal, cleaned up on exit
 * @returns {void}
 */
export function setupListeners() {
    Events.listenGroup(
        "GLOBAL",
        Events.Type.NOTEBOOK_ROUTE_ENTERED,
        async () => {
            const title = await Utils.waitForElement(Find.notebookTitle, 100);
            if (!title) {
                Logger.NotebookScraper.WARN_TITLE_NOT_FOUND();
                return;
            }

            State.Notebooks.title = title.textContent.trim();
            Logger.NotebookScraper.LOG_TITLE_CAPTURED(State.Notebooks.title);
        },
    );
}
