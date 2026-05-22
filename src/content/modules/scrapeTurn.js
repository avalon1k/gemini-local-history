/* scrapeTurn.js */
import * as Db from "content/db.js";
import * as Events from "content/core/customEvents.js";
import * as RelativeFind from "content/dom/relativeFinder.js";
import * as Utils from "content/core/utils.js";
import * as Selectors from "content/core/selectors.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

/**
 * @typedef {Object} TurnCompletedEvent
 * @property {HTMLElement} turnContainer
 * @property {string} url
 */

/**
 * Initializes the scraper by listening for completed DOM turns.
 * NOTE: Also captures cancelled inferences — Gemini sets avatar
 * status to "completed" when the user manually stops generation.
 * @returns {void}
 */
export function initScrapeTurn() {
    if (State.Scrape.initialized) return;
    State.Scrape.initialized = true;

    Events.listen(
        Events.Type.DOM_TURN_COMPLETED,
        (/** @type {CustomEvent} */ { detail }) => {
            const { turnContainer, url } = detail;
            if (turnContainer instanceof HTMLElement) {
                scrapeAndSave(turnContainer, url);
            } else {
                Logger.ScrapeTurn.WARN_BAD_SNAPSHOT(turnContainer);
            }
        },
    );

    Logger.ScrapeTurn.LOG_INITIALIZED();
}

/**
 * Extracts a completed turn from the conversation container and saves it.
 * @param {HTMLElement} turnContainer - The active live turn container.
 * @param {string} urlAtCompletion - The URL at the moment of completion.
 * @returns {Promise<void>}
 */
export async function scrapeAndSave(turnContainer, urlAtCompletion) {
    const { userQuery, modelResponse } =
        RelativeFind.turnComponents(turnContainer);
    try {
        if (!userQuery || !modelResponse) {
            Logger.ScrapeTurn.WARN_MISSING_ELEMENTS();
            return;
        }

        // Calculate the turnIndex relative to all turns currently in the DOM
        const turnContainers = Array.from(
            document.querySelectorAll(
                Selectors.Gemini.CHAT_STAGE_TURN_CONTAINER,
            ),
        );
        const turnIndex = turnContainers.indexOf(turnContainer);
        if (turnIndex === -1) {
            // TODO: this gets hit every single time I make a new chat from a live chat. It's safe, but it should probably be fixed.
            console.warn(
                "Gemini Local History: turnContainer is not present in the DOM during scraping.",
            );
            return;
        }

        const { title, turnData } = buildTurnData(
            userQuery,
            modelResponse,
            turnContainer,
            turnIndex,
        );

        const url = resolveUrl(urlAtCompletion); // this is still needed for canceled prompts

        const chatData = {
            url,
            email: State.Session.email,
            title,
        };

        await Db.saveChatTurn(chatData, turnData);

        // This avoids sending unnecessary update events to sidebar.js
        if (!State.Nav.browserUrl.has(url)) {
            Logger.ScrapeTurn.LOG_UNIQUE_URL();
            Events.dispatch(Events.Type.APP_URL_UPDATE, { url });
            State.Nav.browserUrl.add(url);
            State.Nav.liveViewUrl = url;
        }

        // sync state to other tabs
        Events.broadcast(Events.Mode.BROADCAST_SYNC_HISTORY);

        Logger.ScrapeTurn.LOG_SAVED();
    } catch (err) {
        Logger.ScrapeTurn.ERR_SAVE_FAILED(err);
    }
}

/**
 * Builds normalized turn data from the live user/model nodes
 * plus the cleaned cloned turn HTML.
 * @param {HTMLElement} userQuery
 * @param {HTMLElement} modelResponse
 * @param {HTMLElement} turnContainer
 * @param {number} turnIndex
 * @returns {{ title: string, turnData: { outerHtml: string, promptText: string, responseText: string, turnIndex: number } }}
 */
function buildTurnData(userQuery, modelResponse, turnContainer, turnIndex) {
    const queryLines = userQuery.querySelectorAll(".query-text-line");

    let promptText = Array.from(queryLines)
        .map((line) =>
            line instanceof HTMLElement ? line.textContent.trim() : "",
        )
        .join("\n")
        .trim();

    const responseText =
        modelResponse instanceof HTMLElement
            ? modelResponse.textContent.trim()
            : "";

    const title =
        promptText.length > 35
            ? promptText.substring(0, 35) + "..."
            : promptText;

    return {
        title,
        turnData: {
            outerHtml: turnContainer.outerHTML,
            promptText,
            responseText,
            turnIndex,
        },
    };
}

/**
 * Determines the final URL for a chat record.
 * Handles:
 * - all existing/valid chats and
 * - fresh chats: Google's URL hash bug on canceled prompts
 * - potential edge case where URL hash hydrates extremely late.
 * @param {string} urlAtCompletion
 * @returns {string}
 */
function resolveUrl(urlAtCompletion) {
    const isGeneric = (url) => url.match(/\/app($|\?)/);
    const isValid = (url) => url.includes("/app/") && !isGeneric(url);

    const currentUrl = window.location.href;

    // 1. If we already had a specific chat ID at completion, use it.
    if (isValid(urlAtCompletion)) {
        return urlAtCompletion;
    }

    // 2. If Google upgraded the URL during our 1s wait, use that real ID!
    if (isValid(currentUrl)) {
        return currentUrl;
    }

    // 3. Fallback: We are still generic  Apply a custom hash. (cancelled/bugged, forever stuck).
    const hash = Utils.generateHexHash(16);
    const patchedUrl = urlAtCompletion.replace(/\/app.*/, `/app/${hash}`);

    // Update the address bar only if we haven't navigated away from the generic /app page.
    if (isGeneric(currentUrl)) {
        history.pushState(null, "", patchedUrl); // will not cause a refresh.
    }

    return patchedUrl;
}
