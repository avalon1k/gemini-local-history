/* views.js */
import * as Events from "content/core/customEvents.js";
import * as Selectors from "content/core/selectors.js";
import * as Db from "content/db.js";
import * as Styles from "content/modules/extractStyles.js";

/**
 * @typedef {Object} RendererRefs
 * @property {HTMLElement} liveView
 * @property {HTMLElement} archiveView
 * @property {HTMLElement} archiveScroller
 */

/**
 * @typedef {Object} ViewSwitchEvent
 * @property {import("content/core/customEvents.js").CustomEventMode} mode
 * @property {string} url
 */

/**
 * Sets up initial #liveView and #archiveView DOM structure
 * @param {HTMLElement} chatHistory
 * @param {HTMLElement} infiniteScroller
 * @returns {HTMLElement | null}
 */
export function initViews(chatHistory, infiniteScroller) {
    const liveView = createLiveView(chatHistory);
    if (!liveView) {
        console.error(
            "Gemini Local History: Failed to create liveView wrapper.",
        );
        return null;
    }

    const archiveRefs = createArchiveView(chatHistory, infiniteScroller);
    if (!archiveRefs) {
        console.error(
            "Gemini Local History: Failed to create archiveView wrapper.",
        );
        return null;
    }

    const { archiveView, archiveScroller } = archiveRefs;
    liveView.insertAdjacentElement("afterend", archiveView);

    const refs = {
        liveView,
        archiveView,
        archiveScroller,
    };

    Events.listen(Events.Type.APP_VIEW_SWITCH, (e) => {
        handleViewSwitch(
            /** @type {ViewSwitchEvent} */ (/** @type {any} */ (e).detail),
            refs,
        );
    });
    console.log("Gemini Local History: initChatStage() complete.");
    return liveView;
}

/**
 * Helper: for initChatStage
 * @param {HTMLElement} chatHistory
 * @returns {HTMLElement | null}
 */
function createLiveView(chatHistory) {
    const parent = chatHistory.parentElement;
    if (!parent) {
        console.error(
            "Gemini Local History: chatHistory has no parent element.",
        );
        return null;
    }

    const autosuggestScrim = parent.querySelector(
        Selectors.Gemini.CHAT_STAGE_AUTOSUGGEST_SCRIM,
    );

    const liveView = document.createElement("div");
    liveView.id = "liveView";

    parent.insertBefore(liveView, chatHistory);
    liveView.appendChild(chatHistory);

    if (autosuggestScrim instanceof HTMLElement) {
        liveView.appendChild(autosuggestScrim);
    }

    return liveView;
}

/**
 * Helper: for initChatStage
 * @param {HTMLElement} chatHistory
 * @param {HTMLElement} infiniteScroller
 * @returns {{archiveView: HTMLElement, archiveScroller: HTMLElement} | null}
 */
function createArchiveView(chatHistory, infiniteScroller) {
    const archiveView = document.createElement("div");
    archiveView.id = "archiveView";
    archiveView.style.display = "none";

    const archiveChatHistory = chatHistory.cloneNode(false);
    if (!(archiveChatHistory instanceof HTMLElement)) {
        console.error(
            "Gemini Local History: Failed to clone chatHistory for archive.",
        );
        return null;
    }
    archiveChatHistory.id = "archiveChatHistory";

    const archiveScroller = infiniteScroller.cloneNode(false);
    if (!(archiveScroller instanceof HTMLElement)) {
        console.error(
            "Gemini Local History: Failed to clone infiniteScroller for archive.",
        );
        return null;
    }
    archiveScroller.id = "archiveScroller";
    archiveScroller.removeAttribute("data-test-id");

    archiveChatHistory.appendChild(archiveScroller);
    archiveView.appendChild(archiveChatHistory);

    return { archiveView, archiveScroller };
}

/**
 * handles "glh-view-switch" events
 * @param {ViewSwitchEvent} event
 * @param {RendererRefs} refs
 * @returns {Promise<void>}
 */
async function handleViewSwitch(event, refs) {
    const { mode, url } = event;

    if (mode === Events.Mode.ARCHIVE) {
        if (!url) {
            console.error(
                "Gemini Local History: Cannot swap to ARCHIVE without a URL.",
            );
            return;
        }
        await switchToArchive(refs, url);
        return;
    }

    if (mode === Events.Mode.LIVE || mode === Events.Mode.RESET_TO_LIVE) {
        switchToLive(refs);
    }
}

/**
 * Switches to archive mode by rendering saved turn containers.
 * @param {RendererRefs} refs
 * @param {string} url
 * @returns {Promise<void>}
 */
async function switchToArchive(refs, url) {
    const { liveView, archiveView, archiveScroller } = refs;
    const profiler = createArchiveProfiler("template", archiveScroller);
    Styles.toggleLoadingBar(liveView);

    profiler.mark("start");

    const [entries, styleBundle] = await Promise.all([
        Db.getChatEntries(url),
        Db.getStyleBundle(url),
    ]);

    profiler.mark("data-ready");

    Styles.injectArchiveStyles(styleBundle?.cssText || "");

    archiveScroller.scrollTop = 0;

    const template = document.createElement("template");
    template.innerHTML = entries.map((e) => e.outerHtml).join("");

    archiveScroller.replaceChildren(template.content);

    Styles.showArchiveView(liveView, archiveView);
    Styles.toggleInputArea(false);

    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);

    profiler.mark("before-scroll");

    profiler.measure("data load", "start", "data-ready");
    profiler.measure("time until scroll", "start", "before-scroll");

    await profiler.measureScrollJank(() => {
        archiveScroller.scrollTo({
            top: archiveScroller.scrollHeight,
            behavior: "smooth",
        });
    });

    profiler.measure("scroll duration", "scroll-start", "scroll-end");
}

/**
 * @param {HTMLElement} root
 */
async function waitForArchiveLayoutToSettle(root) {
    if (!(root instanceof HTMLElement)) return;
    // Wait for web fonts, if relevant.
    if (document.fonts?.ready) {
        await document.fonts.ready;
    }

    // Wait for images already in DOM.
    const nodeList = root.querySelectorAll("img");
    if (!(nodeList instanceof Iterator)) return;
    const images = [...nodeList];

    await Promise.allSettled(
        images.map((img) => {
            if (img.complete) return Promise.resolve();

            if (img.decode) {
                return img.decode().catch(() => {});
            }

            return new Promise((resolve) => {
                img.addEventListener("load", resolve, { once: true });
                img.addEventListener("error", resolve, { once: true });
            });
        }),
    );

    // Force layout now that fonts/images are more likely stable.
    void root.offsetHeight;

    // Wait until size stops changing for a couple frames.
    let lastHeight = -1;
    let stableFrames = 0;

    while (stableFrames < 2) {
        await new Promise(requestAnimationFrame);

        const height = root.scrollHeight;

        if (height === lastHeight) {
            stableFrames++;
        } else {
            stableFrames = 0;
            lastHeight = height;
        }
    }
}

function createArchiveProfiler(label, scroller) {
    const id = `${label}-${crypto.randomUUID()}`;

    const mark = (name) => performance.mark(`${id}:${name}`);

    const measure = (name, start, end) => {
        performance.measure(
            `${label}: ${name}`,
            `${id}:${start}`,
            `${id}:${end}`,
        );

        const entry = performance.getEntriesByName(`${label}: ${name}`).at(-1);
        console.log(`[${label}] ${name}: ${entry.duration.toFixed(2)}ms`);
    };

    async function measureScrollJank(scrollFn) {
        let frames = 0;
        let slowFrames = 0;
        let worstFrame = 0;
        let last = performance.now();
        let running = true;

        function tick(now) {
            if (!running) return;

            const delta = now - last;
            last = now;

            frames++;
            worstFrame = Math.max(worstFrame, delta);

            // 60fps frame budget is ~16.67ms.
            if (delta > 20) slowFrames++;

            requestAnimationFrame(tick);
        }

        requestAnimationFrame(tick);

        const startTop = scroller.scrollTop;

        mark("scroll-start");
        scrollFn();

        await waitForScrollEnd(scroller, startTop);

        running = false;
        mark("scroll-end");

        console.log(`[${label}] scroll frames:`, {
            frames,
            slowFrames,
            worstFrame: `${worstFrame.toFixed(2)}ms`,
        });
    }

    return { mark, measure, measureScrollJank };
}

function waitForScrollEnd(scroller, startTop) {
    return new Promise((resolve) => {
        let lastTop = startTop;
        let stableFrames = 0;

        function check() {
            const currentTop = scroller.scrollTop;

            if (currentTop === lastTop) {
                stableFrames++;
            } else {
                stableFrames = 0;
                lastTop = currentTop;
            }

            // Smooth scroll usually has ended once position is stable for a few frames.
            if (stableFrames >= 4) {
                resolve();
            } else {
                requestAnimationFrame(check);
            }
        }

        requestAnimationFrame(check);
    });
}

/**
 * Switches back to the live Gemini view.
 * @param {RendererRefs} refs
 * @returns {void}
 */
function switchToLive(refs) {
    const { liveView, archiveView, archiveScroller } = refs;

    Styles.showLiveView(liveView, archiveView);

    archiveScroller.innerHTML = "";
    Styles.removeArchiveStyles();

    Styles.toggleInputArea(true);
}
