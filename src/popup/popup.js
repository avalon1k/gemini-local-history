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
            enabledValue.style.color = extensionStatus ? "#7aa2f7" : "#a9b1d6";

            // Update Activity State
            if (activityStatus === undefined) {
                indicator.style.backgroundColor = "#e0af68"; // Tokyo Yellow
                indicator.style.boxShadow = "0 0 12px #e0af68";
                statusValue.textContent = "Syncing with page...";
                statusValue.style.color = "#e0af68";
                return;
            }

            if (!activityStatus) {
                indicator.style.backgroundColor = "#9ece6a"; // Tokyo Green
                indicator.style.boxShadow = "0 0 12px #9ece6a";
                statusValue.textContent = "Active (Activity OFF)";
                statusValue.style.color = "#9ece6a";
            } else {
                indicator.style.backgroundColor = "#f7768e"; // Tokyo Red
                indicator.style.boxShadow = "0 0 12px #f7768e";
                statusValue.textContent = "Inactive (Activity ON)";
                statusValue.style.color = "#f7768e";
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
