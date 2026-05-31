/* scrapeTurn.js */
import * as Db from "content/db.js";
import * as Events from "content/core/events.js";
import * as RelativeFind from "content/dom/relativeFinder.js";
import * as Utils from "content/core/utils.js";
import * as Selectors from "content/core/selectors.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

// TODO:
// 
// 1. This is failing on case:
// - send prompt, cancel it
// It is still scraping and storing canceled prompts
//
// 2. We are also failing on case:
// - send prompt, edit it
// Fails on model response streaming finished, or streaming active
//
// We are scraping the junk on both of those cases.
// The solution will most likely include using turnIndex and URL guards

// UPDATE:
// Gemini is so bugged (bad). 
// Now, when you cancel a prompt during streaming, it bugs your session.
// it puts your last prompt's text back into your input, then does not let you re-send it.
// the input-area's "Send" button is stuck to the grayed-out disabled, and shows the stale streaming icon.
// 
// NOTE: The session is not fully bricked. You are still able to continue the chat if you edit the turn.
// that is the only workaround. Although the next prompt sent seems to consistently do not work. Only 1+ prompts work (from my testing).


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
    Events.listenGroup(
        "APP",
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
 * @param {string} url - The URL at the moment of turn signal event.
 * @returns {Promise<void>}
 */
export async function scrapeAndSave(turnContainer, url) {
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
            Logger.ScrapeTurn.WARN_NOT_IN_DOM();
            return;
        }

        const { title, turnData } = buildTurnData(
            userQuery,
            modelResponse,
            turnContainer,
            turnIndex,
        );

        url = resolveUrl(url); // this is still needed for canceled prompts

        const chatData = {
            url,
            email: State.Session.email,
            title,
        };

        // Turn 1:  pendingTitle is truthy  → notebook path, then set activeUrl, clear pendingTitle
        // Turn 2+: pendingTitle is ""      → activeUrl === url → notebook path
        // Regular: pendingTitle is ""      → activeUrl !== url → regular path
        const isNotebook = State.Notebooks.pendingTitle || State.Notebooks.activeUrl === url;

        if (isNotebook) {
            await Db.saveNotebookChatTurn({
                ...chatData,
                // Empty string on turns 2+ — saveNotebookChatTurn upsert preserves
                // the existing notebookTitle via `existingChat?.notebookTitle || chatData.notebookTitle`.
                notebookTitle: State.Notebooks.pendingTitle,
            }, turnData);

            if (State.Notebooks.pendingTitle) {
                State.Notebooks.activeUrl = url;  // lock session to this /app/<hash>
                State.Notebooks.pendingTitle = ""; // consumed
            }
        } else {
            await Db.saveChatTurn(chatData, turnData);
        }

        // This avoids sending unnecessary update events to sidebar.js
        if (!State.Nav.uniqueUrls.has(url)) {
            Logger.ScrapeTurn.LOG_UNIQUE_URL();
            Events.dispatch(Events.Type.APP_URL_UPDATE, { url, isNotebook });
            State.Nav.uniqueUrls.add(url);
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


    // TODO: make this use the <title> in <head>.
    // gemini *does* create an AI summary of the first prompt, but only in <title> for some reason.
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

    // TODO: this should use the entire user-query text, and we should make sidebar.js truncate the displayed title.
    // Do this so that /search can display longer results.
    const title =
        promptText.length > 35 ? promptText.substring(0, 35) : promptText;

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
 * @param {string} url
 * @returns {string}
 */
function resolveUrl(url) {
    const isGeneric = (url) => url.match(/\/app($|\?)/);
    const isValid = (url) => url.includes("/app/") && !isGeneric(url);

    // 1. If we already had a specific chat ID at completion, use it.
    if (isValid(url)) {
        return url;
    }

    // 3. Fallback: We are still generic  Apply a custom hash. (cancelled/bugged, forever stuck).
    const hash = Utils.generateHexHash(16);
    const patchedUrl = url.replace(/\/app.*/, `/app/${hash}`);

    // set this so router.js::handleNavigation can early return (router.js resets to `false`)
    State.Nav.ignoreHistoryState = true;
    history.pushState(null, "", patchedUrl); // will not cause a refresh.

    return patchedUrl;
}
