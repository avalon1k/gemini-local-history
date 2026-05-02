/* scrapeTurn.js */
import * as Styles from "content/modules/extractStyles.js";
import * as Db from "content/db.js";
import * as Events from "content/core/customEvents.js";
import * as RelativeFind from "content/dom/relativeFinder.js";
import { State } from "content/core/state.js";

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
    Events.listen(
        Events.Type.DOM_TURN_COMPLETED,
        (/** @type {CustomEvent} */ { detail }) => {
            const turnContainer = detail;
            if (turnContainer instanceof HTMLElement) {
                scrapeAndSave(turnContainer);
            } else {
                console.warn(
                    "Gemini Local History: initScraper() > DOM_TURN_COMPLETED listener() > turnContainer is not an HTMLElement",
                );
                console.log(turnContainer);
            }
        },
    );
    console.log("Gemini Local History: initScraper() initialized");
}

/**
 * Extracts a completed turn from the conversation container and saves it.
 * @param {HTMLElement} turnContainer
 */
export async function scrapeAndSave(turnContainer) {
    const { userQuery, modelResponse } =
        RelativeFind.turnComponents(turnContainer);

    if (!userQuery || !modelResponse) {
        console.warn(
            "Gemini Local History: Missing turn elements inside container.",
        );
        return;
    }
    // right before cloneNode(true)
    console.log(
        "live code blocks at scrape time:",
        turnContainer.querySelectorAll("code-block").length,
        turnContainer.querySelectorAll('[data-test-id="code-content"]').length,
    );

    // ---- CLONE FULL TURN ----
    const clonedTurn = turnContainer.cloneNode(true);
    if (!(clonedTurn instanceof HTMLElement)) return;

    try {
        const { title, turnData } = buildTurnData(
            userQuery,
            modelResponse,
            clonedTurn,
        );

        // If chat is new
        if (!State.fingerprint) {
            State.fingerprint = await computeFingerprint(turnContainer);
            State.bundleExists = await Db.styleBundleExists(State.fingerprint);
        }

        // If chat is new AND there was no style bundle found in the DB
        if (!State.bundleExists) {
            const cssText = Styles.extract(turnContainer);
            if (cssText) {
                await Db.saveStyleBundle(State.fingerprint, cssText);
                State.bundleExists = true;
            }
        }

        await Db.saveChatTurn(
            window.location.href,
            State.email,
            title,
            turnData,
            State.fingerprint,
        );

        Events.dispatch(Events.Type.APP_URL_UPDATE, {}); // this should maybe pass the URL instead of sidebar getting it itself. it's more effort though.

        const bc = new BroadcastChannel(Events.Type.BROADCAST);
        bc.postMessage({
            mode: Events.Mode.BROADCAST_SYNC_HISTORY,
            url: window.location.href,
        });
        bc.close();

        console.log("Gemini Local History: Turn saved successfully.");
    } catch (err) {
        console.error("Gemini Local History: Failed to save turn:", err);
    }
}

/**
 * Builds normalized turn data from the live user/model nodes
 * plus the cleaned cloned turn HTML.
 * @param {Element} userQuery
 * @param {Element} modelResponse
 * @param {Element} clonedTurn
 * @returns {{ title: string, turnData: {
 *   prompt: string,
 *   response: string,
 *   outerHtml: string,
 *   plaintext: string
 * }}}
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
        promptText.substring(0, 35) + (promptText.length > 35 ? "..." : "");

    const turnData = {
        prompt: promptText,
        response: responseText,
        outerHtml: clonedTurn.outerHTML,
        plaintext: `${promptText}\n\n${responseText}`,
    };

    return { title, turnData };
}

/**
 * Computes a stable fingerprint for the current Gemini DOM/CSS build.
 * @param {Element} turnContainer
 * @returns {Promise<string>}
 * */
async function computeFingerprint(turnContainer) {
    // gets all content hash file names
    const assetSet = new Set(
        Array.from(
            document.querySelectorAll(
                'script[src], link[rel="stylesheet"][href]',
            ),
        )
            .map((el) => {
                let url = "";

                if (el instanceof HTMLScriptElement) {
                    url = el.src;
                } else if (el instanceof HTMLLinkElement) {
                    url = el.href;
                }

                // Strip query params and get the filename
                return url.split("/").pop()?.split("?")[0] || "";
            })
            .filter((name) => /[.-][a-f0-9]{8,32}\./i.test(name)), // look for content hashes ONLY
    );
    // Now sort the UNIQUE names from that set and join
    const assetString = Array.from(assetSet).sort().join("|");

    const ngAttributes = new Set();
    const walker = document.createTreeWalker(
        turnContainer,
        NodeFilter.SHOW_ELEMENT,
    );

    // gets 20 unique angular component IDs
    while (walker.nextNode() && ngAttributes.size < 20) {
        const el = walker.currentNode;
        if (!(el instanceof Element)) continue;

        for (const attr of Array.from(el.attributes)) {
            if (
                attr.name.startsWith("_ngcontent") ||
                attr.name.startsWith("_nghost")
            ) {
                ngAttributes.add(attr.name);
            }
        }
    }

    // builds the hash from those two strings
    const domString = Array.from(ngAttributes).sort().join(",");
    const combined = `${assetString}::${domString}`;
    const msgUint8 = new TextEncoder().encode(combined);
    const hashBuffer = await crypto.subtle.digest("SHA-256", msgUint8);

    return (
        Array.from(new Uint8Array(hashBuffer))
            // "%02x" equivalent
            .map((b) => b.toString(16).padStart(2, "0"))
            .join("")
    );
}
