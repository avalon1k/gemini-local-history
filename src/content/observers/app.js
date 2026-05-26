/* observers/app.js */
import * as Events from "content/core/events.js";
import * as Find from "content/dom/finder.js";
import * as Detect from "content/dom/detector.js";
import * as Utils from "content/core/utils.js";
import { Logger } from "content/core/logger.js";
import { createWrapperDom, setupListeners } from "content/modules/views.js";
import { initScrapeTurn } from "content/modules/scrapeTurn.js";
import {
    initTurnSignal,
    destroyTurnSignal,
} from "content/scrapers/turnSignal.js";

/**
 * Self-contained app observer for scraping and views.
 * Handles waiting for the DOM, bootstrapping dependencies, wiring the observer.
 *
 * @returns {Promise<void>}
 */
export async function chatStageObserver() {
    const signal = Events.getGroupSignal("APP");

    initScrapeTurn(); // no element dependency

    const elements = await Utils.waitForElement(
        Find.chatStage,
        100,
        signal,
    );
    if (!elements) return;

    const { chatHistory, infiniteScroller } = elements;
    const liveView = createWrapperDom(chatHistory, infiniteScroller);
    if (!liveView) return;

    initTurnSignal(800);
    signal.addEventListener("abort", destroyTurnSignal);

    const stopObserver = Utils.watchElement(liveView, {
        onAttribute: (el) => Detect.turnMutation(el, liveView),
        onAdded: (el) => Detect.turnMutation(el, liveView),
        config: {
            attributes: true,
            childList: true,
            subtree: true,
        },
    });
    signal.addEventListener("abort", stopObserver);

    Logger.Observers.LOG_VIEWS();
}
