/* scripts/rescrape.js */
const { firefox } = require("playwright");
const path = require("path");
const fs = require("fs");
const execSync = require("child_process").execSync;

(async () => {
    const profilePath = path.join(__dirname, "../docs/playwright-profile");

    // Resolve the default Firefox profile from profiles.ini so the path never goes stale.
    const firefoxDir = path.join(process.env.HOME, ".config/mozilla/firefox");
    const profilesIni = fs.readFileSync(
        path.join(firefoxDir, "profiles.ini"),
        "utf8",
    );
    const defaultPathMatch = profilesIni.match(
        /\[Install[^\]]+\][^[]*Default=([^\n]+)/,
    );
    const firefoxProfileDir = defaultPathMatch
        ? path.join(firefoxDir, defaultPathMatch[1].trim())
        : null;
    const firefoxCookiesDb = firefoxProfileDir
        ? path.join(firefoxProfileDir, "cookies.sqlite")
        : null;

    const stylesDir = path.join(__dirname, "../src/styles");
    const templatesPath = path.join(
        __dirname,
        "../src/content/core/templates.js",
    );

    // Track if we need to rollback
    let shouldRollback = true;

    try {
        // Read Google session cookies from Firefox's cookies.sqlite.
        // Firefox holds a WAL lock on the live file, so we copy it (+ WAL files) to a
        // temp location first — the copy is never locked and is safe to query.
        console.log("Reading Google session cookies from Firefox profile...");
        const sameSiteMap = { 0: "None", 1: "Lax", 2: "Strict" };
        let playwrightCookies = [];
        if (firefoxCookiesDb && fs.existsSync(firefoxCookiesDb)) {
            const tmpDb = path.join(profilePath, "cookies-tmp.sqlite");
            fs.mkdirSync(profilePath, { recursive: true });
            fs.copyFileSync(firefoxCookiesDb, tmpDb);
            for (const ext of ["-wal", "-shm"]) {
                const src = firefoxCookiesDb + ext;
                if (fs.existsSync(src)) fs.copyFileSync(src, tmpDb + ext);
            }
            try {
                const query =
                    "SELECT name, value, host, path, expiry, isSecure, isHttpOnly, sameSite " +
                    "FROM moz_cookies " +
                    "WHERE host LIKE '%.google.com' OR host = 'gemini.google.com'";
                const raw = execSync(`sqlite3 -json "${tmpDb}" "${query}"`, {
                    encoding: "utf8",
                });
                playwrightCookies = JSON.parse(raw).map((c) => ({
                    name: c.name,
                    value: c.value,
                    domain: c.host,
                    path: c.path,
                    expires: c.expiry > 0 ? Math.floor(c.expiry / 1000) : -1,
                    secure: Boolean(c.isSecure),
                    httpOnly: Boolean(c.isHttpOnly),
                    sameSite: sameSiteMap[c.sameSite] ?? "None",
                }));
                console.log(
                    `Loaded ${playwrightCookies.length} Google cookies.`,
                );
            } finally {
                // Clean up temp files regardless of success or failure
                for (const ext of ["", "-wal", "-shm"]) {
                    const f = tmpDb + ext;
                    if (fs.existsSync(f)) fs.unlinkSync(f);
                }
            }
        } else {
            console.warn(
                "cookies.sqlite not found — you will need to log in manually.",
            );
        }

        console.log("Launching browser with profile:", profilePath);
        const context = await firefox.launchPersistentContext(profilePath, {
            headless: false, // Must be false to allow manual login if needed
            viewport: { width: 1280, height: 900 },
        });

        // Inject Google session cookies before navigating
        if (playwrightCookies.length > 0) {
            await context.addCookies(playwrightCookies);
            console.log(
                "Injected Google session cookies into browser context.",
            );
        }

        // Use the page Firefox already opened on launch rather than spawning a second window.
        const page = context.pages()[0] ?? (await context.newPage());

        // Fail fast on all action timeouts (hover, click, fill, etc.).
        // Navigation timeout is kept high separately so page.goto() doesn't abort early.
        page.setDefaultTimeout(3000);
        page.setDefaultNavigationTimeout(30000);

        console.log("Navigating to Gemini...");
        await page.goto("https://gemini.google.com/app");

        // Ensure Activity is ON — sidebar expandable-section only renders when Activity is ON with chats.
        console.log(
            "Verifying Gemini Activity is ON (waiting for sidebar history list)...",
        );
        try {
            await page.waitForSelector(
                'expandable-section[data-test-id="chats-expandable-section"]',
                { timeout: 3000 },
            );
        } catch {
            console.log(
                "\n======================================================",
            );
            console.log("WARNING: The sidebar history list did not load.");
            console.log(
                'Please make sure "Gemini Apps Activity" is ON in the settings.',
            );
            console.log(
                "If you see history chats in the sidebar, the script will proceed.",
            );
            console.log("Press ENTER in the terminal once you are ready.");
            console.log(
                "======================================================\n",
            );
            await new Promise((resolve) => process.stdin.once("data", resolve));
        }

        // Temporary storage for scraped templates in memory
        const scrapedTemplates = {};

        // Helper function to extract and save HTML to memory.
        // stripChildSelector: if provided, matching descendants are removed from a clone before capture.
        async function captureHtml(selector, key, stripChildSelector = null) {
            const el = await page.locator(selector).first();
            if ((await el.count()) === 0) {
                console.warn(
                    `Selector not found: ${selector}. Skipping key: ${key}`,
                );
                return false;
            }
            let html = await el.evaluate(
                (node, { stripSel, k }) => {
                    const clone = node.cloneNode(true);
                    if (stripSel) {
                        clone
                            .querySelectorAll(stripSel)
                            .forEach((child) => child.remove());
                    }
                    if (
                        [
                            "ITEM",
                            "MOBILE_ITEM",
                            "NOTEBOOK_ITEM",
                            "MOBILE_NOTEBOOK_ITEM",
                        ].includes(k)
                    ) {
                        clone
                            .querySelectorAll("a")
                            .forEach((a) => a.removeAttribute("href"));
                    }
                    return clone.outerHTML;
                },
                { stripSel: stripChildSelector, k: key },
            );
            // Strip comments, jslog analytics attributes, and collapse whitespace
            html = html
                .replace(/<!--[\s\S]*?-->/g, "")
                .replace(/\s+jslog="[^"]*"/g, "")
                .replace(/\s+/g, " ")
                .trim();

            // Adhere to Chrome Web Store impersonation rules by branding our local containers
            if (key.includes("SHIMMED_SIDEBAR")) {
                html = html
                    .replace(
                        /(class="expandable-section-title[^>]*">)Recents(<\/span>)/g,
                        "$1Local History$2",
                    )
                    .replace(
                        /aria-label="Toggle Recents"/g,
                        'aria-label="Toggle Local History"',
                    );
            }
            if (key.includes("NOTEBOOK_SHIM")) {
                html = html
                    .replace(
                        /(class="expandable-section-title[^>]*">)Notebooks(<\/span>)/g,
                        "$1Local Notebooks$2",
                    )
                    .replace(
                        /aria-label="Toggle Notebooks"/g,
                        'aria-label="Toggle Local Notebooks"',
                    );
            }

            scrapedTemplates[key] = html;
            console.log(`Captured template: ${key}`);
            return true;
        }

        // 1. Scrape Desktop Sidebar HTML
        console.log("\n--- Scraping Desktop Sidebar ---");
        await captureHtml(
            'expandable-section[storagekey="chats"]',
            "SHIMMED_SIDEBAR",
            "mat-nav-list gem-nav-list-item",
        );
        await captureHtml(
            'expandable-section[storagekey="chats"] gem-nav-list-item[data-test-id="conversation"]',
            "ITEM",
        );

        // 2. Scrape Mobile Sidebar HTML
        console.log("\n--- Scraping Mobile Sidebar ---");
        console.log("Resizing window to mobile...");
        await page.setViewportSize({ width: 390, height: 844 });
        await page.reload();
        // On mobile the sidebar is collapsed — open it via the hamburger button first.
        let mobileClicked = false;
        const selectors = [
            "chat-app-side-nav-menu-button button",
            "button[aria-label='Open sidebar']",
            "side-nav-menu-button gem-icon-button",
        ];
        for (const sel of selectors) {
            try {
                const count = await page.locator(sel).count();
                if (count > 0) {
                    await page.locator(sel).first().click();
                    mobileClicked = true;
                    break;
                }
            } catch {
                // Ignore
            }
        }
        if (!mobileClicked) {
            console.warn(
                "Could not click mobile sidebar button — MOBILE_* templates may be stale",
            );
        }

        await page
            .waitForSelector('expandable-section[storagekey="chats"]', {
                timeout: 5000,
            })
            .catch(() =>
                console.warn(
                    "Timeout: mobile sidebar expandable-section not found — MOBILE_* templates may be stale",
                ),
            );
        await captureHtml(
            'expandable-section[storagekey="chats"]',
            "MOBILE_SHIMMED_SIDEBAR",
            "mat-nav-list gem-nav-list-item",
        );
        await captureHtml(
            'expandable-section[storagekey="chats"] gem-nav-list-item[data-test-id="conversation"]',
            "MOBILE_ITEM",
        );

        // Resize back to desktop
        console.log("Restoring desktop viewport...");
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto("https://gemini.google.com/app");

        // 3. Scrape Search & Overlay HTML
        console.log("\n--- Scraping Search HTML (zero-state) ---");
        // Click the sidebar search link rather than navigating directly — avoids a full page
        // reload and keeps us within the SPA so the 3s action timeout is sufficient.
        await page.locator('bard-sidenav a[href="/search"]').click();
        await page
            .waitForSelector(".search-window-container", {
                timeout: 3000,
                state: "attached",
            })
            .catch(() =>
                console.warn("Timeout: .search-window-container not found"),
            );

        await page
            .waitForSelector("h3.recent-conversations-header", {
                timeout: 10000,
                state: "attached",
            })
            .catch(() =>
                console.warn(
                    "Timeout: h3.recent-conversations-header not found — RECENT_* templates will be skipped",
                ),
            );

        // Zero-state templates (no typing required, Activity ON with chats)
        await captureHtml(
            "h3.recent-conversations-header",
            "RECENT_CONVERSATIONS_HEADING",
        );
        await captureHtml(
            ".recent-conversations-container",
            "RECENT_CONVERSATIONS_CONTAINER",
            ".conversation-container",
        );
        await captureHtml(
            ".recent-conversations-container .conversation-container",
            "RECENT_ITEM",
        );
        await captureHtml(".bottom-gutter", "RECENT_BOTTOM_GUTTER");

        // Type a common letter to trigger search results
        console.log("\n--- Scraping Search HTML (results state) ---");
        const searchInput = 'input[data-test-id="search-input"]';
        await page.locator(searchInput).fill("a");
        await page
            .waitForSelector("h3.search-results-message", {
                timeout: 3000,
                state: "attached",
            })
            .catch(() =>
                console.warn(
                    "Timeout: search results did not appear — RESULT_* templates will be skipped",
                ),
            );
        await captureHtml("h3.search-results-message", "RESULT_HEADER");
        await captureHtml(
            ".results-scroll-container",
            "RESULT_CONTAINER",
            ".search-results-list li",
        );
        await captureHtml(".search-results-list li", "RESULT_ITEM");
        await captureHtml(
            'gem-icon-button[data-test-id="clear-button"]',
            "RESULT_CLEAR_BUTTON",
        );

        // Type a nonsense string to trigger no-results state
        console.log("\n--- Scraping Search HTML (no-results state) ---");
        await page.locator(searchInput).fill("zqxjvglhtest");
        await page
            .waitForSelector(".no-results", {
                timeout: 3000,
                state: "attached",
            })
            .catch(() =>
                console.warn("Timeout: no-results element did not appear"),
            );
        await captureHtml(".no-results", "NO_RESULTS");

        // Overlay templates — open action menu on a sidebar item
        console.log("\n--- Scraping Overlay HTML ---");
        await page.goto("https://gemini.google.com/app");
        // The actions button is hidden until the chat item is hovered — hover it first.
        await page
            .locator('gem-nav-list-item[data-test-id="conversation"]')
            .first()
            .hover()
            .catch(() =>
                console.warn(
                    "Could not hover chat item — actions button may not be visible",
                ),
            );
        const hasActionsButton = await page
            .waitForSelector('[data-test-id="actions-menu-button"]', {
                timeout: 3000,
            })
            .then(() => true)
            .catch(() => {
                console.warn(
                    "Timeout: actions-menu-button not found — overlay templates will be skipped",
                );
                return false;
            });

        async function openActionsMenu() {
            await page
                .locator('[data-test-id="actions-menu-button"]')
                .first()
                .hover();
            await page
                .locator('[data-test-id="actions-menu-button"]')
                .first()
                .click();
            await page
                .waitForSelector(".mat-mdc-menu-panel", { timeout: 3000 })
                .catch(() =>
                    console.warn(
                        "Timeout: .mat-mdc-menu-panel did not appear after clicking actions menu",
                    ),
                );
        }

        async function captureOverlayInnerHtml(key) {
            const html = await page.evaluate(() => {
                const el = document.querySelector(".cdk-overlay-container");
                if (!el) return null;
                return el.innerHTML
                    .replace(/<!--[\s\S]*?-->/g, "")
                    .replace(/\s+jslog="[^"]*"/g, "")
                    .replace(/\s+/g, " ")
                    .trim();
            });
            if (html) {
                scrapedTemplates[key] = html;
                console.log(`Captured template: ${key}`);
            } else {
                console.warn(`Could not capture ${key} innerHTML.`);
            }
        }

        // ITEM_MENU_DIALOG — capture HTML and CSS while menu is open
        if (hasActionsButton) await openActionsMenu();
        if (hasActionsButton) await captureOverlayInnerHtml("ITEM_MENU_DIALOG");

        // Scrape cdk-overlay CSS while menu panel is in the DOM
        // 4. Scrape CSS
        // scrapeCssRules is defined here so cdk-overlay can be scraped
        // while the menu panel is still in the DOM (before Escape).
        console.log("\n--- Scraping Stylesheets ---");

        const scrapeCssRules = async (rootSelector) => {
            return await page.evaluate((sel) => {
                const root = document.querySelector(sel);
                if (!root) return null;

                // Strips pseudo-elements and interactive states at depth 0 only,
                // so :not(:hover) stays intact while a standalone :hover is removed.
                function cleanForQuery(s) {
                    s = s.replace(/::[a-zA-Z0-9_-]+/g, "");
                    s = s.replace(/::?(before|after|placeholder)/gi, "");
                    let result = "",
                        depth = 0;
                    for (let i = 0; i < s.length; i++) {
                        if (s[i] === "(" || s[i] === "[") depth++;
                        else if (s[i] === ")" || s[i] === "]") depth--;
                        if (s[i] === ":" && depth === 0) {
                            const m = s
                                .slice(i)
                                .match(
                                    /^:(hover|active|focus(-visible|-within)?)\b/i,
                                );
                            if (m) {
                                i += m[0].length - 1;
                                continue;
                            }
                        }
                        result += s[i];
                    }
                    return result.trim();
                }
                // Splits a selector string on commas that are NOT inside parens/brackets.
                function splitOnTopLevelCommas(s) {
                    const parts = [];
                    let depth = 0,
                        current = "";
                    for (const ch of s) {
                        if (ch === "(" || ch === "[") depth++;
                        else if (ch === ")" || ch === "]") depth--;
                        if (ch === "," && depth === 0) {
                            parts.push(current.trim());
                            current = "";
                        } else {
                            current += ch;
                        }
                    }
                    if (current.trim()) parts.push(current.trim());
                    return parts;
                }
                // Splits a selector part on spaces that are NOT inside parens/brackets.
                function splitOnTopLevelSpaces(s) {
                    const tokens = [];
                    let depth = 0,
                        current = "";
                    for (const ch of s) {
                        if (ch === "(" || ch === "[") depth++;
                        else if (ch === ")" || ch === "]") depth--;
                        if (ch === " " && depth === 0) {
                            if (current) {
                                tokens.push(current);
                                current = "";
                            }
                        } else {
                            current += ch;
                        }
                    }
                    if (current) tokens.push(current);
                    return tokens;
                }
                // Returns true if any comma-part of selectorText matches an element
                // inside root. Pseudo-states are stripped at depth 0 for the test so
                // hover/focus rules are not incorrectly discarded.
                function selectorMatchesAnyElement(selectorText, root) {
                    return splitOnTopLevelCommas(selectorText).some((part) => {
                        const cleaned = cleanForQuery(part.trim());
                        if (!cleaned) return false;
                        try {
                            return (
                                root.matches(cleaned) ||
                                !!root.querySelector(":scope " + cleaned)
                            );
                        } catch {
                            return false;
                        }
                    });
                }
                // Returns the last non-combinator token of each comma-part joined with
                // ", ". Strips parent context after confirming the rule matches inside root.
                function extractLastToken(selectorText) {
                    const parts = splitOnTopLevelCommas(selectorText)
                        .map((part) => {
                            const tokens = splitOnTopLevelSpaces(
                                part.trim(),
                            ).filter(
                                (t) => t !== ">" && t !== "+" && t !== "~",
                            );
                            return tokens[tokens.length - 1] || null;
                        })
                        .filter(Boolean);
                    return parts.length > 0 ? parts.join(", ") : null;
                }
                async function getRulesFromSheet(sheet) {
                    try {
                        return Array.from(sheet.cssRules || []);
                    } catch {
                        if (sheet.href) {
                            try {
                                const res = await fetch(sheet.href);
                                const text = await res.text();
                                const el = document.createElement("style");
                                el.textContent = text;
                                document.head.appendChild(el);
                                const rules = Array.from(
                                    el.sheet.cssRules || [],
                                );
                                el.remove();
                                return rules;
                            } catch {
                                return [];
                            }
                        }
                        return [];
                    }
                }

                const matchedRules = [];
                const sheets = Array.from(document.styleSheets);

                const processSheet = async () => {
                    for (const sheet of sheets) {
                        const rules = await getRulesFromSheet(sheet);
                        for (const rule of rules) {
                            if (rule instanceof CSSStyleRule) {
                                if (
                                    !selectorMatchesAnyElement(
                                        rule.selectorText,
                                        root,
                                    )
                                )
                                    continue;
                                const selector = extractLastToken(
                                    rule.selectorText,
                                );
                                if (selector)
                                    matchedRules.push(
                                        `${selector} { ${rule.style.cssText} }`,
                                    );
                            } else if (rule instanceof CSSGroupingRule) {
                                const matching = Array.from(rule.cssRules)
                                    .filter((r) => r instanceof CSSStyleRule)
                                    .map((r) => {
                                        if (
                                            !selectorMatchesAnyElement(
                                                r.selectorText,
                                                root,
                                            )
                                        )
                                            return null;
                                        const selector = extractLastToken(
                                            r.selectorText,
                                        );
                                        if (!selector) return null;
                                        return `${selector} { ${r.style.cssText} }`;
                                    })
                                    .filter(Boolean);
                                if (matching.length > 0) {
                                    const header = rule.cssText
                                        .slice(0, rule.cssText.indexOf("{"))
                                        .trim();
                                    matchedRules.push(
                                        `${header} {\n  ${matching.join("\n  ")}\n}`,
                                    );
                                }
                            }
                        }
                    }
                };

                return processSheet().then(() =>
                    Array.from(new Set(matchedRules)).join("\n\n"),
                );
            }, rootSelector);
        };

        // cdk-overlay CSS — scraped while menu panel is in the DOM
        if (hasActionsButton) {
            const cdkCss = await scrapeCssRules(".cdk-overlay-container");
            if (cdkCss) {
                const scopedCdkCss = `@scope (.cdk-overlay-container.glh-dialog-open) {\n${cdkCss}\n}`;
                fs.writeFileSync(
                    path.join(stylesDir, "cdk-overlay-vendor-dump.css"),
                    scopedCdkCss,
                    "utf8",
                );
                console.log("Saved CSS to cdk-overlay-vendor-dump.css");
            } else {
                console.warn(
                    "Could not extract CSS for .cdk-overlay-container",
                );
            }
        }

        // DELETE_DIALOG
        if (hasActionsButton) {
            await page.locator('[data-test-id="delete-button"]').click();
            await page
                .waitForSelector("mat-dialog-container", { timeout: 3000 })
                .catch(() =>
                    console.warn(
                        "Timeout: mat-dialog-container did not appear for DELETE_DIALOG",
                    ),
                );
            await captureOverlayInnerHtml("DELETE_DIALOG");
            await page.keyboard.press("Escape");
            await page
                .waitForSelector("mat-dialog-container", {
                    state: "hidden",
                    timeout: 3000,
                })
                .catch(() =>
                    console.warn("Timeout: delete dialog did not close"),
                );
        }

        // RENAME_DIALOG
        if (hasActionsButton) {
            await openActionsMenu();
            await page.locator('[data-test-id="rename-button"]').click();
            await page
                .waitForSelector("mat-dialog-container", { timeout: 3000 })
                .catch(() =>
                    console.warn(
                        "Timeout: mat-dialog-container did not appear for RENAME_DIALOG",
                    ),
                );
            await captureOverlayInnerHtml("RENAME_DIALOG");
            await page.keyboard.press("Escape");
            await page
                .waitForSelector("mat-dialog-container", {
                    state: "hidden",
                    timeout: 3000,
                })
                .catch(() =>
                    console.warn("Timeout: rename dialog did not close"),
                );
        }

        // sidebar CSS — on /app, no overlay open
        console.log("\n--- Scraping sidebar CSS ---");
        const sidebarCss = await scrapeCssRules(
            'expandable-section[data-test-id="chats-expandable-section"]',
        );
        if (sidebarCss) {
            const scopedSidebarCss = `@scope (#glh-sidebar-shim, #glh-notebook-shim) {\n${sidebarCss}\n}`;
            fs.writeFileSync(
                path.join(stylesDir, "sidebar-vendor-dump.css"),
                scopedSidebarCss,
                "utf8",
            );
            console.log("Saved CSS to sidebar-vendor-dump.css");
        } else {
            console.warn("Could not extract CSS for sidebar scroller");
        }

        // search CSS — click sidebar search link (SPA navigation, no full reload)
        console.log("\n--- Scraping search CSS ---");
        await page.locator('bard-sidenav a[href="/search"]').click();
        await page
            .waitForSelector(".search-window-container", {
                timeout: 3000,
                state: "attached",
            })
            .catch(() =>
                console.warn(
                    "Timeout: .search-window-container not found for CSS scrape",
                ),
            );
        // Type "a" to ensure search-snippet (results list) is populated in the DOM
        await page.locator(searchInput).fill("a");
        await page
            .waitForSelector("search-snippet", { timeout: 3000 })
            .catch(() =>
                console.warn(
                    "Timeout: search-snippet not found for CSS scrape",
                ),
            );

        const searchCss = await scrapeCssRules(".search-window-container");
        if (searchCss) {
            const scopedSearchCss = `@scope (.search-window-container) {\n${searchCss}\n}`;
            fs.writeFileSync(
                path.join(stylesDir, "search-vendor-dump.css"),
                scopedSearchCss,
                "utf8",
            );
            console.log("Saved CSS to search-vendor-dump.css");
        } else {
            console.warn("Could not extract CSS for .search-window-container");
        }

        console.log("\nClosing browser...");
        await context.close();

        // 1. Desktop Notebook Shim Synthesis
        if (scrapedTemplates["SHIMMED_SIDEBAR"]) {
            let html = scrapedTemplates["SHIMMED_SIDEBAR"];
            html = html.replaceAll(
                'storagekey="chats"',
                'storagekey="notebooks"',
            );
            html = html.replaceAll(
                'data-test-id="chats-expandable-section"',
                'data-test-id="notebooks-expandable-section"',
            );
            html = html.replaceAll(
                'aria-label="Toggle Local History"',
                'aria-label="Toggle Local Notebooks"',
            );
            html = html.replaceAll(
                'class="expandable-section-title gds-body-s">Local History</span>',
                'class="expandable-section-title gds-body-s">Local Notebooks</span>',
            );
            html = html.replaceAll(
                'class="expandable-section-title gds-body-l">Local History</span>',
                'class="expandable-section-title gds-body-l">Local Notebooks</span>',
            );
            html = html.replaceAll(
                'id="sidenav-section-content-chats"',
                'id="sidenav-section-content-notebooks"',
            );
            html = html.replaceAll(
                'aria-controls="sidenav-section-content-chats"',
                'aria-controls="sidenav-section-content-notebooks"',
            );
            scrapedTemplates["NOTEBOOK_SHIM"] = html;
            console.log("Synthesized NOTEBOOK_SHIM from SHIMMED_SIDEBAR.");
        }

        // 2. Mobile Notebook Shim Synthesis
        if (scrapedTemplates["MOBILE_SHIMMED_SIDEBAR"]) {
            let html = scrapedTemplates["MOBILE_SHIMMED_SIDEBAR"];
            html = html.replaceAll(
                'storagekey="chats"',
                'storagekey="notebooks"',
            );
            html = html.replaceAll(
                'data-test-id="chats-expandable-section"',
                'data-test-id="notebooks-expandable-section"',
            );
            html = html.replaceAll(
                'aria-label="Toggle Local History"',
                'aria-label="Toggle Local Notebooks"',
            );
            html = html.replaceAll(
                'class="expandable-section-title gds-body-s">Local History</span>',
                'class="expandable-section-title gds-body-s">Local Notebooks</span>',
            );
            html = html.replaceAll(
                'class="expandable-section-title gds-body-l">Local History</span>',
                'class="expandable-section-title gds-body-l">Local Notebooks</span>',
            );
            html = html.replaceAll(
                'id="sidenav-section-content-chats"',
                'id="sidenav-section-content-notebooks"',
            );
            html = html.replaceAll(
                'aria-controls="sidenav-section-content-chats"',
                'aria-controls="sidenav-section-content-notebooks"',
            );
            scrapedTemplates["MOBILE_NOTEBOOK_SHIM"] = html;
            console.log(
                "Synthesized MOBILE_NOTEBOOK_SHIM from MOBILE_SHIMMED_SIDEBAR.",
            );
        }

        // 3. Desktop Notebook Item Synthesis
        if (scrapedTemplates["ITEM"]) {
            let html = scrapedTemplates["ITEM"];
            const oldIconPattern =
                /<div[^>]*class="[^"]*leading-icon-container removed[^"]*"[^>]*><\/div>/;
            const newIconHtml = `<div _ngcontent-ng-c2488691588="" matlistitemicon="" class="mat-mdc-list-item-icon leading-icon-container mdc-list-item__start"><gem-icon _ngcontent-ng-c2488691588="" class="gem-nav-list-item-icon ng-star-inserted"><mat-icon role="img" class="mat-icon notranslate lm-icon-m lumi-symbols mat-ligature-font mat-icon-no-color ng-star-inserted" aria-hidden="true" data-mat-icon-type="font" data-mat-icon-name="notebook" data-mat-icon-namespace="lumi-symbols" fonticon="notebook"></mat-icon></gem-icon></div>`;

            const itemContentMatch = html.match(/_ngcontent-(ng-c\d+)/);
            if (itemContentMatch) {
                const itemContentHash = itemContentMatch[1];
                const iconWithCorrectHost = newIconHtml.replaceAll(
                    "ng-c2488691588",
                    itemContentHash,
                );
                html = html.replace(oldIconPattern, iconWithCorrectHost);
            }
            scrapedTemplates["NOTEBOOK_ITEM"] = html;
            console.log("Synthesized NOTEBOOK_ITEM from ITEM.");
        }

        // 4. Mobile Notebook Item Synthesis
        if (scrapedTemplates["MOBILE_ITEM"]) {
            let html = scrapedTemplates["MOBILE_ITEM"];
            const oldIconPattern =
                /<div[^>]*class="[^"]*leading-icon-container removed[^"]*"[^>]*><\/div>/;
            const newIconHtml = `<div _ngcontent-ng-c2488691588="" matlistitemicon="" class="mat-mdc-list-item-icon leading-icon-container mdc-list-item__start"><gem-icon _ngcontent-ng-c2488691588="" class="gem-nav-list-item-icon ng-star-inserted"><mat-icon role="img" class="mat-icon notranslate lm-icon-xl lumi-symbols mat-ligature-font mat-icon-no-color ng-star-inserted" aria-hidden="true" data-mat-icon-type="font" data-mat-icon-name="notebook" data-mat-icon-namespace="lumi-symbols" fonticon="notebook"></mat-icon></gem-icon></div>`;

            const itemContentMatch = html.match(/_ngcontent-(ng-c\d+)/);
            if (itemContentMatch) {
                const itemContentHash = itemContentMatch[1];
                const iconWithCorrectHost = newIconHtml.replaceAll(
                    "ng-c2488691588",
                    itemContentHash,
                );
                html = html.replace(oldIconPattern, iconWithCorrectHost);
            }
            scrapedTemplates["MOBILE_NOTEBOOK_ITEM"] = html;
            console.log("Synthesized MOBILE_NOTEBOOK_ITEM from MOBILE_ITEM.");
        }

        // 5. Integrate HTML Templates in templates.js
        console.log("\n--- Integrating Scraped Templates in templates.js ---");
        let templatesContent = fs.readFileSync(templatesPath, "utf8");

        // Update explicitly scraped keys
        for (const [key, rawHtml] of Object.entries(scrapedTemplates)) {
            const regex = new RegExp(`(${key}:\\s*\`)([\\s\\S]*?)(\`)`);
            if (regex.test(templatesContent)) {
                // Indent HTML lines to preserve format styling
                const indentedHtml = rawHtml
                    .split("\n")
                    .map((line) => "    " + line)
                    .join("\n");
                templatesContent = templatesContent.replace(
                    regex,
                    `$1\n${indentedHtml}\n$3`,
                );
                console.log(`Updated template key: ${key}`);
            } else {
                console.warn(`Key not found in templates.js: ${key}`);
            }
        }

        // Targeted hash propagation for NO_RECENT_CONVERSATIONS.
        // It shares its Angular component with RECENT_ITEM (both _ngcontent-ng-c<same>),
        // but NO_RECENT_CONVERSATIONS is not scraped directly (requires Activity ON with no chats).
        // Extract the new hash from the scraped RECENT_ITEM and apply it.
        if (scrapedTemplates["RECENT_ITEM"]) {
            const newHashMatch =
                scrapedTemplates["RECENT_ITEM"].match(/_ngcontent-ng-c\d+/);
            if (newHashMatch) {
                const newHash = newHashMatch[0];
                const noRecentRegex =
                    /(NO_RECENT_CONVERSATIONS:\s*`)([\s\S]*?)(`)/;
                const noRecentMatch = templatesContent.match(noRecentRegex);
                if (noRecentMatch) {
                    const oldHashMatch =
                        noRecentMatch[2].match(/_ngcontent-ng-c\d+/);
                    const oldHash = oldHashMatch ? oldHashMatch[0] : null;
                    if (oldHash && oldHash !== newHash) {
                        const updated = noRecentMatch[2].replaceAll(
                            oldHash,
                            newHash,
                        );
                        templatesContent = templatesContent.replace(
                            noRecentRegex,
                            `$1${updated}$3`,
                        );
                        console.log(
                            `Updated NO_RECENT_CONVERSATIONS hash: ${oldHash} -> ${newHash}`,
                        );
                    } else {
                        console.log(
                            "NO_RECENT_CONVERSATIONS hash is already up to date.",
                        );
                    }
                }
            }
        }

        fs.writeFileSync(templatesPath, templatesContent, "utf8");

        // 6. Format and Validate
        console.log("\nRunning Prettier formatting...");
        execSync(
            'npx prettier --write "src/content/core/templates.js" "src/styles/*-vendor-dump.css"',
            { stdio: "inherit" },
        );

        console.log("\nVerifying codebase build stability...");
        execSync("npm run verify", { stdio: "inherit" });

        console.log("\n======================================================");
        console.log("SUCCESS: Re-scrape and templates integration complete!");
        console.log("======================================================\n");
        shouldRollback = false;
        process.exit(0);
    } catch (error) {
        console.error(
            "\n======================================================",
        );
        console.error("FATAL ERROR DURING SCRAPE/INTEGRATION:", error.message);
        console.error(
            "======================================================\n",
        );

        if (shouldRollback) {
            console.log(
                "Rolling back templates.js and vendor stylesheets to committed state...",
            );
            try {
                execSync(
                    "git restore src/content/core/templates.js src/styles/",
                    { stdio: "inherit" },
                );
                console.log("Rollback completed.");
            } catch (rollbackErr) {
                console.error(
                    "Rollback failed. Please check `git status` manually.",
                    rollbackErr.message,
                );
            }
        }
        process.exit(1);
    }
})();
