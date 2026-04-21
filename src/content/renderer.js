import { getChatEntries } from "../db.js";

let parentA = null;
let parentB = null;
let inputArea = null;

/**
 * Initializes the dual-parent stage and wraps the live conversation.
 */
export function initRenderer() {
    // Identify the live conversation container
    // We target the one that is currently a child of the main scroller
    const realContainer = document.querySelector(
        'infinite-scroller[data-test-id="chat-history-container"] .conversation-container',
    );

    if (!realContainer) {
        console.warn(
            "Gemini Local History: Could not find conversation-container to wrap.",
        );
        return;
    }

    const mainStage = realContainer.parentElement;

    // 1. Create and Setup Parent A
    parentA = document.createElement("div");
    parentA.id = "local-history-parent-a";

    // Wrap the real container
    mainStage.insertBefore(parentA, realContainer);
    parentA.appendChild(realContainer);

    // 2. Create and Setup Parent B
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
}

/**
 * Switches the UI to the Archived View
 * @param {string} url - The key to fetch from Dexie
 */
async function switchToArchive(url) {
    // 1. Fetch all turns for this specific chat
    const entries = await getChatEntries(url);

    // 2. Build the combined HTML string
    // Since scrapeAndSave now stores the full .conversation-container,
    // we just join the strings.
    const fullHistoryHTML = entries.map((entry) => entry.innerHtml).join("");

    // 3. Inject into Parent B
    parentB.innerHTML = fullHistoryHTML;

    // 4. Toggle Visibility
    parentA.style.display = "none";
    parentB.style.display = "block";

    // 5. Lock Input Area
    if (inputArea) {
        inputArea.style.setProperty("border", "2px solid red", "important");
        inputArea.style.pointerEvents = "none"; // Prevent accidental typing/clicks
        inputArea.style.opacity = "0.8";
    }

    // Scroll Parent B to the bottom so user sees latest turns first
    window.scrollTo(0, document.body.scrollHeight);
}

/**
 * Switches the UI back to the Live Gemini Session
 */
function switchToLive() {
    // 1. Toggle Visibility
    parentB.style.display = "none";
    parentA.style.display = "block";

    // 2. Cleanup Parent B to free memory and prevent ID collisions
    parentB.innerHTML = "";

    // 3. Unlock Input Area
    if (inputArea) {
        inputArea.style.removeProperty("border");
        inputArea.style.pointerEvents = "auto";
        inputArea.style.opacity = "1";
    }
}
