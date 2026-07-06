/* scripts/browser-selector-check.js */
// Paste this directly into your browser console on gemini.google.com
// Enter a prompt query manually first if you want to test active chat selectors.

(async () => {
    // Selectors copy-pasted from src/content/core/selectors.js (excluding unused or template-only dialogs)
    const Gemini = {
        SIDEBAR_NAG_BOX: '[data-test-id="bard-activity-disabled-message"]',
        SIDEBAR_SCROLLER:
            'infinite-scroller:not([data-test-id="chat-history-container"], #archiveScroller)',
        OVERLAY_CONTAINER: ".cdk-overlay-container",
        INPUT_GRADIENT: ".content-container > chat-window",
        INPUT_CONTAINER: "chat-window input-container",
        CHAT_STAGE_ABOVE_WINDOW_DESKTOP: "bard-sidenav-content",
        CHAT_STAGE_ABOVE_WINDOW_MOBILE: ".main-content .content-container",
        CHAT_STAGE_WINDOW: "chat-window-content",
        CHAT_STAGE_SCROLLER:
            'infinite-scroller[data-test-id="chat-history-container"]',
        CHAT_STAGE_HISTORY: "#chat-history",
        CHAT_STAGE_TURN_CONTAINER: ".conversation-container",
        GOOGLE_ACCOUNT: 'a[href^="https://accounts.google.com/SignOutOptions"]',
        SEARCH_WINDOW_CONTAINER: ".search-window-container",
        SEARCH_INPUT: 'input[data-test-id="search-input"]',
        SEARCH_CONTAINER: ".search-container",
        SEARCH_ZERO_STATE: "search-zero-state",
        SIDEBAR_NEW_CHAT_BUTTON: 'a[href="/app"]',
    };

    const isSearch = window.location.pathname.includes("/search");
    const isApp =
        window.location.pathname.includes("/app") ||
        window.location.pathname === "/";

    const passed = [];
    const failed = [];
    const skipped = [];

    function check(key, selector, condition = true) {
        if (!condition) {
            skipped.push({ key, selector });
            return;
        }
        const el = document.querySelector(selector);
        if (el) {
            passed.push({ key, selector });
            console.log(
                `%c[PASS]%c ${key} ("${selector}")`,
                "color: #10b981; font-weight: bold",
                "color: inherit",
            );
        } else {
            failed.push({ key, selector });
            console.error(
                `%c[FAIL]%c ${key} ("${selector}") - Element not found`,
                "color: #ef4444; font-weight: bold",
                "color: inherit",
            );
        }
    }

    console.log(
        `%c=== GEMINI SELECTOR CHECKER ===`,
        "font-size: 14px; font-weight: bold; color: #3b82f6",
    );
    console.log(`URL: ${window.location.href}`);
    console.log(`Viewport: ${window.innerWidth}x${window.innerHeight}`);

    // Trigger overlay container creation if possible by hovering the close sidebar button (tooltips use CDK overlays)
    const closeSidebarBtn = document.querySelector(
        '[aria-label="Close sidebar"]',
    );
    if (closeSidebarBtn) {
        closeSidebarBtn.dispatchEvent(
            new MouseEvent("mouseover", { bubbles: true }),
        );
        await new Promise((r) => setTimeout(r, 250)); // Allow tooltip to render
    }

    if (isApp) {
        console.log(
            "\n%c--- Checking Desktop App Layout ---",
            "font-weight: bold; color: #f59e0b",
        );
        check("SIDEBAR_SCROLLER", Gemini.SIDEBAR_SCROLLER);
        check("SIDEBAR_NEW_CHAT_BUTTON", Gemini.SIDEBAR_NEW_CHAT_BUTTON);
        check("INPUT_CONTAINER", Gemini.INPUT_CONTAINER);
        check("INPUT_GRADIENT", Gemini.INPUT_GRADIENT);
        check(
            "CHAT_STAGE_ABOVE_WINDOW_DESKTOP",
            Gemini.CHAT_STAGE_ABOVE_WINDOW_DESKTOP,
        );
        check(
            "CHAT_STAGE_ABOVE_WINDOW_MOBILE",
            Gemini.CHAT_STAGE_ABOVE_WINDOW_MOBILE,
        );
        check("CHAT_STAGE_WINDOW", Gemini.CHAT_STAGE_WINDOW);
        check("GOOGLE_ACCOUNT", Gemini.GOOGLE_ACCOUNT);
        check("OVERLAY_CONTAINER", Gemini.OVERLAY_CONTAINER);
        check("SIDEBAR_NAG_BOX", Gemini.SIDEBAR_NAG_BOX); // Activity OFF indicator

        console.log(
            "\n%c--- Checking Chat Stage ---",
            "font-weight: bold; color: #f59e0b",
        );
        const hasHistory =
            document.querySelector(Gemini.CHAT_STAGE_TURN_CONTAINER) !== null;
        check("CHAT_STAGE_SCROLLER", Gemini.CHAT_STAGE_SCROLLER, hasHistory);
        check("CHAT_STAGE_HISTORY", Gemini.CHAT_STAGE_HISTORY, hasHistory);
        check(
            "CHAT_STAGE_TURN_CONTAINER",
            Gemini.CHAT_STAGE_TURN_CONTAINER,
            hasHistory,
        );
        if (!hasHistory) {
            console.log(
                "%c[INFO] Active chat checks skipped. Type a prompt first to test them.",
                "color: #6b7280; font-style: italic",
            );
        }

        // Programmatically navigate to search route
        const searchLink = document.querySelector(
            'bard-sidenav a[href="/search"], a[href="/search"]',
        );
        if (searchLink) {
            console.log(
                "\n%cNavigating to /search route programmatically...",
                "color: #3b82f6; font-style: italic",
            );
            searchLink.click();
            await new Promise((r) => setTimeout(r, 1000)); // Wait for SPA route transition

            console.log(
                "\n%c--- Checking Search Route Layout ---",
                "font-weight: bold; color: #f59e0b",
            );
            check("SEARCH_WINDOW_CONTAINER", Gemini.SEARCH_WINDOW_CONTAINER);
            check("SEARCH_INPUT", Gemini.SEARCH_INPUT);
            check("SEARCH_CONTAINER", Gemini.SEARCH_CONTAINER);
            check("SEARCH_ZERO_STATE", Gemini.SEARCH_ZERO_STATE);

            // Navigate back to app route
            const appLink = document.querySelector(
                'bard-sidenav a[href="/app"], a[href="/app"]',
            );
            if (appLink) {
                console.log(
                    "\n%cNavigating back to /app route...",
                    "color: #3b82f6; font-style: italic",
                );
                appLink.click();
            }
        }
    } else if (isSearch) {
        console.log(
            "\n%c--- Checking Search Route Layout ---",
            "font-weight: bold; color: #f59e0b",
        );
        check("SEARCH_WINDOW_CONTAINER", Gemini.SEARCH_WINDOW_CONTAINER);
        check("SEARCH_INPUT", Gemini.SEARCH_INPUT);
        check("SEARCH_CONTAINER", Gemini.SEARCH_CONTAINER);
        check("SEARCH_ZERO_STATE", Gemini.SEARCH_ZERO_STATE);
    }

    console.log(
        "\n%c======================================================",
        "color: #3b82f6",
    );
    console.log(
        `%cSELECTORS VALIDATION SUMMARY`,
        "font-weight: bold; color: #3b82f6",
    );
    console.log(
        `%c======================================================`,
        "color: #3b82f6",
    );
    console.log(
        `%cPASSED:  ${passed.length}`,
        "color: #10b981; font-weight: bold",
    );
    console.log(
        `%cFAILED:  ${failed.length}`,
        failed.length > 0
            ? "color: #ef4444; font-weight: bold"
            : "color: #10b981; font-weight: bold",
    );
    console.log(`%cSKIPPED: ${skipped.length}`, "color: #6b7280");
    console.log(
        `%c======================================================`,
        "color: #3b82f6",
    );

    if (failed.some((f) => f.key === "OVERLAY_CONTAINER")) {
        console.log(
            "%cTip: If OVERLAY_CONTAINER failed, ensure the sidebar drawer is open before running the script so the close button tooltip can trigger.",
            "color: #f59e0b; font-style: italic; font-weight: bold",
        );
    }
})();
