/* background.js */

browser.webNavigation.onHistoryStateUpdated.addListener((details) => {
    browser.tabs
        .sendMessage(details.tabId, {
            type: "LOCATION_CHANGED",
            url: details.url,
        })
        .catch(() => {
            // Content script might not be injected yet, safe to ignore.
        });
});
