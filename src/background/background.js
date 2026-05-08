/* background.js */
import * as Events from "content/core/customEvents.js";

browser.webNavigation.onHistoryStateUpdated.addListener((details) => {
    browser.tabs
        .sendMessage(details.tabId, {
            type: Events.Mode.BROWSER_URL_CHANGE,
            url: details.url,
        })
        .catch(() => {
            // Content script might not be injected yet, safe to ignore.
        });
});
