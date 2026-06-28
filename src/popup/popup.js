/* popup.js */
document.addEventListener("DOMContentLoaded", async () => {
    const enabledValue = document.getElementById("enabled-value");
    const purgeModal = document.getElementById("purge-modal");
    /** @type {HTMLInputElement} */
    const toggle = document.querySelector("#extension-toggle");

    /**
     * Reads cached chat/turn counts from browser.storage.local.
     * Counts are written by the content script via db.js::persistStats() after every DB write.
     * Returns zeros if Gemini has never been opened (no data written yet).
     * @returns {Promise<{chats: number, turns: number}>}
     */
    async function getStats() {
        const { GLH_STATS } = await browser.storage.local.get("GLH_STATS");
        return GLH_STATS ?? { chats: 0, turns: 0 }; // TODO @priority(medium): make this display "Syncing with page" instead of chat counts if no GLH_STATS were found.
    }

    /**
     * Updates the stats card with current chat and turn counts from IndexedDB.
     * @returns {Promise<void>}
     */
    async function updateStatsUI() {
        const { chats, turns } = await getStats();
        const chatsCount = document.getElementById("chats-count");
        const turnsCount = document.getElementById("turns-count");
        if (chatsCount) chatsCount.textContent = chats.toLocaleString();
        if (turnsCount) turnsCount.textContent = turns.toLocaleString();
    }

    /**
     * Updates the extension toggle UI based on the global EXTENSION_STATUS.
     * EXTENSION_STATUS is not email-scoped — one toggle applies across all accounts.
     * @returns {Promise<void>}
     */
    async function updateExtensionUI() {
        const { EXTENSION_STATUS: extensionStatus = true } =
            await browser.storage.local.get("EXTENSION_STATUS");

        toggle.checked = extensionStatus;
        enabledValue.textContent = extensionStatus ? "Enabled" : "Disabled";

        const toggleCard = document.getElementById("toggle-card");
        if (toggleCard) {
            if (extensionStatus) {
                toggleCard.classList.add("is-enabled");
                toggleCard.classList.remove("is-disabled");
            } else {
                toggleCard.classList.remove("is-enabled");
                toggleCard.classList.add("is-disabled");
            }
        }
    }

    // Initial load
    try {
        await Promise.all([updateStatsUI(), updateExtensionUI()]);

        browser.storage.onChanged.addListener(async (changes, areaName) => {
            if (areaName !== "local") return;
            if ("EXTENSION_STATUS" in changes) await updateExtensionUI();
            if ("GLH_STATS" in changes) await updateStatsUI();
        });
    } catch (e) {
        console.error("Popup: Failed to load state", e);
    }

    // Toggle listener — EXTENSION_STATUS is global, no email needed
    toggle.addEventListener("change", async () => {
        await browser.storage.local.set({ EXTENSION_STATUS: toggle.checked });
        await updateExtensionUI();
    });

    // Purge modal
    document.getElementById("purge-btn").addEventListener("click", () => {
        purgeModal.classList.add("open");
    });

    document.getElementById("cancel-purge").addEventListener("click", () => {
        purgeModal.classList.remove("open");
    });

    document
        .getElementById("confirm-purge")
        .addEventListener("click", async () => {
            await browser.storage.local.set({ GLH_PURGE_REQUESTED: true });
            purgeModal.classList.remove("open");
        });
});
