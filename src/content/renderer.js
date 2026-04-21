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
        const realContainer = document.querySelector(
            'infinite-scroller[data-test-id="chat-history-container"] .conversation-container',
        );

        if (realContainer) {
            clearInterval(setupInterval);
            performStageSetup(realContainer);
        }
    }, 100); // Check every 100ms
}

/**
 * Performs the actual DOM manipulation to create the dual-parent stage.
 * @param {HTMLElement} realContainer - The live .conversation-container found in the DOM.
 */
function performStageSetup(realContainer) {
    const mainStage = realContainer.parentElement;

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

    // 5. Lock Input Area
    // We use a red border and disable pointer events to signal "Read Only" mode.
    if (inputArea) {
        inputArea.style.setProperty("border", "2px solid red", "important");
        inputArea.style.pointerEvents = "none";
        inputArea.style.opacity = "0.8";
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
        inputArea.style.removeProperty("border");
        inputArea.style.pointerEvents = "auto";
        inputArea.style.opacity = "1";
    }
}
