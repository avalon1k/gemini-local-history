(async () => {
    // This allows us to use ES Modules in content scripts
    const src = chrome.runtime.getURL("src/content/main.js");
    await import(src);
})();
