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
 * @returns {void}
 */
export function initScrapeTurn() {
    if (!State.scrapeTurnInitialized) {
        Events.listen(
            Events.Type.DOM_TURN_COMPLETED,
            (/** @type {CustomEvent} */ { detail }) => {
                const { turnContainer } = detail;
                if (turnContainer instanceof HTMLElement) {
                    scrapeAndSave(turnContainer);
                } else {
                    console.warn(
                        "Gemini Local History: scrapeTurn.js(): turnContainer is not an HTMLElement.",
                        turnContainer,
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
 * @param {HTMLElement} turnContainer
 */
export async function scrapeAndSave(turnContainer) {
    const { userQuery, modelResponse } =
        RelativeFind.turnComponents(turnContainer);
    try {
        if (!userQuery || !modelResponse) {
            console.warn(
                "Gemini Local History: Missing turn elements inside container.",
            );
            return;
        }

        // ---- CLONE FULL TURN ----
        const clonedTurn = turnContainer.cloneNode(true);
        if (!(clonedTurn instanceof HTMLElement)) return;

        const { title, turnData } = buildTurnData(
            userQuery,
            modelResponse,
            clonedTurn,
        );
        // TODO: this is an issue if the user navigates to a non-delete route before their first turn has finished streaming, it will mark that url as the data-url.
        // Example: `gemini.google.com/app/search`, is what a sidebar item became.
        const url = window.location.href;
        if (url === window.location.origin + "/app") {
            // TODO: this is an issue.
            // If the user cancels their first prompt during inference,
            // the URL never changes to a hash. This is a google bug lol.
            // But I will have to get around it.
            console.error("scrapeAndSave(): /app case: ", url);
            return;
        }

        const chatData = {
            url: url,
            email: State.email,
            title: title,
        };

        const styleData = await scrapeSheets(turnContainer);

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

    const title = promptText.substring(0, 35) + "...";

    const turnData = {
        outerHtml: clonedTurn.outerHTML,
        plaintext: `${promptText}\n\n${responseText}`,
    };

    return { title, turnData };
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
