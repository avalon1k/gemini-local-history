/* popup.js */
document.addEventListener("DOMContentLoaded", async () => {
    const indicator = document.getElementById("status-indicator");
    const statusValue = document.getElementById("status-value");
    const enabledValue = document.getElementById("enabled-value");
    /** @type {HTMLInputElement} */
    const toggle = document.querySelector("#extension-toggle");

    /**
     * Updates the UI based on the current storage state.
     * @returns {Promise<void>}
     */
    async function updateUI() {
        try {
            const {
                ACTIVITY_STATUS: activityStatus,
                EXTENSION_STATUS: extensionStatus = true,
            } = await browser.storage.local.get([
                "ACTIVITY_STATUS",
                "EXTENSION_STATUS",
            ]);

            console.log(
                "Popup: activityStatus: ",
                activityStatus,
                " extensionStatus: ",
                extensionStatus,
            );

            // Update Enabled State
            toggle.checked = extensionStatus;
            enabledValue.textContent = extensionStatus ? "Enabled" : "Disabled";
            enabledValue.style.color = extensionStatus ? "#8ab4f8" : "#c4c7c5";

            // Update Activity State
            if (activityStatus === undefined) {
                indicator.style.backgroundColor = "#fbbc04"; // Yellow
                indicator.style.boxShadow = "0 0 8px #fbbc04";
                statusValue.textContent = "Syncing with page...";
                return;
            }

            if (!activityStatus) {
                indicator.style.backgroundColor = "#34a853"; // Green
                indicator.style.boxShadow = "0 0 8px #34a853";
                statusValue.textContent = "Active (Activity OFF)";
            } else {
                indicator.style.backgroundColor = "#ea4335"; // Red
                indicator.style.boxShadow = "0 0 8px #ea4335";
                statusValue.textContent = "Inactive (Activity ON)";
            }
        } catch (e) {
            console.error("Popup: Failed to load state", e);
        }
    }

    // Initial load
    await updateUI();

    // Listen for storage changes from background tabs
    browser.storage.onChanged.addListener(async (changes, areaName) => {
        // Optional: Ensure the change happened in local storage
        if (areaName !== "local") return;

        // Check if either specific key was part of the changes object
        if ("ACTIVITY_STATUS" in changes || "EXTENSION_STATUS" in changes) {
            await updateUI();
        }
    });

    // Toggle Listener
    toggle.addEventListener("change", async () => {
        const status = toggle.checked;
        await browser.storage.local.set({ EXTENSION_STATUS: status });
        await updateUI();
    });
});
