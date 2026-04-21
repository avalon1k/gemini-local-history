import { getChatEntries } from "../db.js";

let parentA = null;
let parentB = null;
let inputArea = null;

/**
 * Initializes the renderer by waiting for the Gemini DOM to be ready.
 * Once the conversation container is found, it performs the "Parent A/B" surgery.
 */
export function initRenderer() {
    // We use an interval because Gemini is an SPA; even at document_idle,
    // the actual chat containers might take a few extra ticks to render.
    const setupInterval = setInterval(() => {
        // We look for the scroller, then find the FIRST conversation container inside it
        const scroller = document.querySelector(
            'infinite-scroller[data-test-id="chat-history-container"]',
        );
        const realContainer = scroller?.querySelector(
            ".conversation-container",
        );

        if (realContainer) {
            clearInterval(setupInterval);
            performStageSetup(realContainer);
        }
    }, 100);
}

/**
 * Performs the actual DOM manipulation to create the dual-parent stage.
 * @param {HTMLElement} realContainer - The live .conversation-container found in the DOM.
 */
function performStageSetup(realContainer) {
    const mainStage = realContainer.parentElement;

    /* TODO: fix this. It does not wrap.
     * Also, verify all selectors again.
     *
     *
     * core logic is mostly there, just needs fixing.
     *
     * parentA parentB is wrong. it is not wrapping.
     *
     *
     *  local-sidebar nodes are not getting inserted.
     *
     *
     *  IDB Issue:
     *  the plaintext is only getting the last response / pronmpt.
     *  the innerHTML has the same issue. Only getting response/prompt#1
     *
     *
     *  although thats probably because the chat was stale.
     *
     *
     *
     *
     * get inspriation for bulk delete.
     * from other extensions. Do checkboxes and select all btn.
     *
     *
     * search bar feature. at top of sidebar, or on keymap.
     *
     * scrollbar jump to turn on right. Just like voyager.
     *
     *
     * inject custom instructions in network data. So that they don't show inline, but they still register.A
     *
     * maybe figure out a "prompt vault" system. (Advanced)
     *
     *
     *
     *
     * understand how hashes work on Gemini activity On accts. Thta was a potential issue yestederay.
     *
     *
     *
     * make textarea input WORK WITH CTRL Z on page refresh. Store it in local storage/IDB?
     * */

    // 1. Create and Setup Parent A
    // This will house the live, interactive Gemini session.
    parentA = document.createElement("div");
    parentA.id = "local-history-parent-a";

    // Wrap the real container
    mainStage.insertBefore(parentA, realContainer);
    parentA.appendChild(realContainer);

    // 2. Create and Setup Parent B
    // This will house our local archives.
    parentB = document.createElement("div");
    parentB.id = "local-history-parent-b";
    parentB.style.display = "none"; // Hidden by default

    // Insert Parent B as a sibling to Parent A
    parentA.insertAdjacentElement("afterend", parentB);

    // 3. Cache the Input Area for locking
    inputArea = document.querySelector(".input-area-container");

    // 4. Listen for the swap event from sidebar.js
    window.addEventListener("gemini-history-swap", async (e) => {
        const { mode, url } = e.detail;
        if (mode === "ARCHIVE") {
            await switchToArchive(url);
        } else {
            switchToLive();
        }
    });

    console.log("Gemini Local History: Renderer stage initialized.");
}

/**
 * Switches the UI to the Archived View
 * @param {string} url - The key to fetch from Dexie
 */
async function switchToArchive(url) {
    // 1. Fetch all turns for this specific chat from the DB
    const entries = await getChatEntries(url);

    // 2. Build the combined HTML string
    // Since scrapeAndSave now stores the full .conversation-container wrapper,
    // we simply join the strings together.
    const fullHistoryHTML = entries.map((entry) => entry.innerHtml).join("");

    // 3. Inject into Parent B
    parentB.innerHTML = fullHistoryHTML;

    // 4. Toggle Visibility
    parentA.style.display = "none";
    parentB.style.display = "block";

    // Lock Input Area using the CSS class
    if (inputArea) {
        inputArea.classList.add("input-area-container-locked");
    }

    // Scroll the archive view to the bottom so the latest message is visible.
    window.scrollTo(0, document.body.scrollHeight);
}

/**
 * Switches the UI back to the Live Gemini Session
 */
function switchToLive() {
    // 1. Toggle Visibility
    parentB.style.display = "none";
    parentA.style.display = "block";

    // 2. Cleanup Parent B to free up memory
    parentB.innerHTML = "";

    // 3. Unlock Input Area
    // Restore the native styling by removing our overrides.
    if (inputArea) {
        inputArea.classList.remove("input-area-container-locked");
    }
}
