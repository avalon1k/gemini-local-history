/* scrapeTurn.js */
import * as Db from "content/db.js";
import * as Events from "content/core/customEvents.js";
import * as RelativeFind from "content/dom/relativeFinder.js";
import * as Utils from "content/core/utils.js";
import { State } from "content/core/state.js";
import { extractRelevantRules } from "content/dom/extractStyles.js";

/**
 * @typedef {Object} TurnCompletedEvent
 * @property {HTMLElement} turnContainer
 * @property {string} url
 */

/**
 * Initializes the scraper by listening for completed DOM turns.
 * NOTE: This also captures cancelled inferences, as Gemini sets the avatar
 * status to "completed" when a user manually stops the generation.
 * @returns {void}
 */
export function initScrapeTurn() {
    if (!State.scrapeTurnInitialized) {
        Events.listen(
            Events.Type.DOM_TURN_COMPLETED,
            (/** @type {CustomEvent} */ { detail }) => {
                const { turnSnapshot, urlAtCompletion } = detail;
                if (turnSnapshot instanceof HTMLElement) {
                    scrapeAndSave(turnSnapshot, urlAtCompletion);
                } else {
                    console.warn(
                        "Gemini Local History: scrapeTurn.js(): turnSnapshot is not an HTMLElement.",
                        turnSnapshot,
                    );
                }
            },
        );
        State.scrapeTurnInitialized = true;
    }
    console.log("Gemini Local History: initScrapeTurn() initialized");
}

/**
 * Extracts a completed turn from the conversation container and saves it.
 * @param {HTMLElement} turnSnapshot - The cloned turn container.
 * @param {string} urlAtCompletion - The URL at the moment of completion.
 */
export async function scrapeAndSave(turnSnapshot, urlAtCompletion) {
    const { userQuery, modelResponse } =
        RelativeFind.turnComponents(turnSnapshot);
    try {
        if (!userQuery || !modelResponse) {
            console.warn(
                "Gemini Local History: Missing turn elements inside turn snapshot.",
            );
            return;
        }

        const { title, turnData } = buildTurnData(
            userQuery,
            modelResponse,
            turnSnapshot,
        );

        const url = resolveUrl(urlAtCompletion);

        const chatData = {
            url: url,
            email: State.email,
            title: title,
        };

        const styleData = await scrapeSheets(turnSnapshot);

        await Db.saveChatTurn(chatData, turnData, styleData);

        // This avoids sending unnecessary update events to sidebar.js
        if (!State.browserUrl.has(url)) {
            console.log("Unique URL change event in scrapeAndSave");
            Events.dispatch(Events.Type.APP_URL_UPDATE, {});
            State.browserUrl.add(url);
            State.liveViewUrl = url;
        }

        // sync state to other tabs
        Events.broadcast(Events.Mode.BROADCAST_SYNC_HISTORY);

        console.log("Gemini Local History: Turn saved successfully.");
    } catch (err) {
        console.error("Gemini Local History: Failed to save turn.", err);
    }
}

/**
 * Builds normalized turn data from the live user/model nodes
 * plus the cleaned cloned turn HTML.
 * @param {HTMLElement} userQuery
 * @param {HTMLElement} modelResponse
 * @param {HTMLElement} clonedTurn
 * @returns {{ title: string, turnData: {outerHtml: string, plaintext: string} }}
 }}
 */
function buildTurnData(userQuery, modelResponse, clonedTurn) {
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

    const turnData = {
        outerHtml: clonedTurn.outerHTML,
        plaintext: `${promptText}\n\n${responseText}`,
    };

    return { title, turnData };
}

/**
 * Determines the final URL for a chat record.
 * Handles all existing/valid chats and:
 * Fresh Chats:
 *   Google's URL hash bug on canceled prompts
 *   Edge case where URL hash hydrates extremely late
 * @param {string} urlAtCompletion
 * @returns {string}
 */
function resolveUrl(urlAtCompletion) {
    const isGeneric = /** @param {string} url */ (url) =>
        url.match(/\/app($|\?)/);
    const isValid = /** @param {string} url */ (url) =>
        url.includes("/app/") && !isGeneric(url);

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

/**
 * @param {HTMLElement} turnContainer
 * @returns {Promise<import("content/db.js").StyleData>}
 */
async function scrapeSheets(turnContainer) {
    const sheets = Array.from(document.styleSheets);
    const newStyleIds = [];
    const newStyles = [];

    for (const sheet of sheets) {
        if (State.processedSheets.has(sheet)) continue;
        State.processedSheets.add(sheet);

        const hash = await Utils.createHashFromSheet(sheet);
        if (!hash) continue; // Fail fast on CORS/Inaccessible sheets

        // If it's in IDB, we just need the ID to link to the Chat record
        if (await Db.styleExists(hash)) {
            newStyleIds.push(hash);
            continue;
        }
        // Await the idle period
        await new Promise((resolve) => requestIdleCallback(resolve));

        // Now run the heavy work.
        const cssText = extractRelevantRules(sheet, turnContainer);
        if (!cssText.length) continue;

        newStyleIds.push(hash);
        newStyles.push({
            styleId: hash,
            cssText: cssText,
        });
    }

    return { newStyleIds, newStyles };
}
