(async () => {
    try {
        const src = chrome.runtime.getURL("src/content/main.js");
        await import(src);
        console.log(
            "Gemini Local History: Loader successfully injected main.js",
        );
    } catch (err) {
        console.error(
            "Gemini Local History: Loader failed to inject main.js",
            err,
        );
    }
})();
