import { extractStyles } from "./extractStyles.js";
import { saveStyleBundle, getChat, saveChatTurn } from "../db.js";

/**
 * Extracts a completed turn from the conversation container and saves it.
 *
 * @param {Element} turnContainer
 */
export async function scrapeAndSave(turnContainer) {
    const userQueryNode = turnContainer.querySelector("user-query");
    const modelResponseNode = turnContainer.querySelector("model-response");

    if (!userQueryNode || !modelResponseNode) {
        console.warn("Gemini Local History: Missing turn nodes.");
        return;
    }

    // ---- CLONE FULL TURN ----
    const clonedTurn = turnContainer.cloneNode(true);
    if (!(clonedTurn instanceof Element)) return;

    // cleanClonedTurn(clonedTurn);

    try {
        const { title, turnData } = buildTurnData(
            userQueryNode,
            modelResponseNode,
            clonedTurn,
        );
        let fingerprint = null;
        const existingChat = await getChat(window.location.href);

        // URL doesn't exist in DB (first turn of new chat)
        if (!existingChat) {
            fingerprint = await computeFingerprint(turnContainer);
            const { cssText } = extractStyles(turnContainer);

            if (cssText) {
                await saveStyleBundle(fingerprint, cssText);
            }
        }
        await saveChatTurn(window.location.href, title, turnData, fingerprint);

        window.dispatchEvent(
            new CustomEvent("gemini-history-real-url-updated", {
                detail: { url: window.location.href },
            }),
        );

        const bc = new BroadcastChannel("gemini_local_history");
        bc.postMessage({ type: "SYNC_HISTORY", url: window.location.href });
        bc.close();

        console.log("Gemini Local History: Turn saved successfully.");
    } catch (err) {
        console.error("Gemini Local History: Failed to save turn:", err);
    }
}

/**
 * Cleans a cloned turn by hiding interactive/action elements
 * while preserving layout.
 *
 * @param {Element} clonedTurn
 */
// function cleanClonedTurn(clonedTurn) {
// Hide user query actions
// clonedTurn
// .querySelectorAll("user-query .action-button-container")
// .forEach((el) => {
// el.style.visibility = "hidden";
// el.style.pointerEvents = "none";
// });
// Hide model response actions
// clonedTurn.querySelectorAll("message-actions").forEach((el) => {
// el.style.visibility = "hidden";
// el.style.pointerEvents = "none";
// });
// Hide response headers
// clonedTurn.querySelectorAll(".response-container-header").forEach((el) => {
// el.style.visibility = "hidden";
// el.style.pointerEvents = "none";
// });
// }

/**
 * Builds normalized turn data from the live user/model nodes
 * plus the cleaned cloned turn HTML.
 *
 * @param {Element} userQueryNode
 * @param {Element} modelResponseNode
 * @param {Element} clonedTurn
 * @returns {{ title: string, turnData: {
 *   prompt: string,
 *   response: string,
 *   outerHtml: string,
 *   plaintext: string
 * }}}
 */
function buildTurnData(userQueryNode, modelResponseNode, clonedTurn) {
    const queryLines = userQueryNode.querySelectorAll(".query-text-line");

    let promptText = Array.from(queryLines)
        .map((line) =>
            line instanceof HTMLElement ? line.innerText.trim() : "",
        )
        .join("\n")
        .trim();

    const responseText =
        modelResponseNode instanceof HTMLElement
            ? modelResponseNode.innerText.trim()
            : modelResponseNode.textContent?.trim() || "";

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
 *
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

        for (const attr of el.attributes) {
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
