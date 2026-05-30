/* scrapers/styleScraper.js */
import * as Db from "content/db.js";
import * as Events from "content/core/events.js";
import * as Utils from "content/core/utils.js";
import { State } from "content/core/state.js";

/** @type {string} Active chat URL. Empty string = not yet initialized. */
let url = "";

/**
 * Tracks sheets already processed this chat session.
 * Reset on each APP_URL_UPDATE to ensure new chats get full style coverage.
 * @type {Set<CSSStyleSheet>}
 */
let processedSheets = new Set();

/**
 * Registers the APP_URL_UPDATE listener.
 * Safe to call multiple times.
 * @returns {void}
 */
export function initStyleScraper() {
    Events.listenGroup(
        "GLOBAL",
        Events.Type.APP_URL_UPDATE,
        (/** @type {CustomEvent} */ { detail }) => {
            handleAppUrlUpdate(detail.url);
        },
    );
}

/**
 * Called by the Utils.watchElement() onAdded handler in observers.js.
 * Processes a newly added element in document.head if it is a <style> tag.
 * @param {HTMLElement} el
 * @returns {void}
 */
export function handleStyle(el) {
    if (!(el instanceof HTMLStyleElement)) return;

    // Skip our own injected archive style element.
    if (el.id === "archiveStyle") return;

    const sheet = el.sheet;
    if (!sheet) return;

    // Guard 1: non-/app route — mark processed so we don't reprocess on
    // re-entry, but do not link to any chat.
    if (!window.location.href.includes("/app")) {
        processedSheets.add(sheet);
        return;
    }

    // Guard 2: URL race — url is stale or not yet set. Do NOT add to
    // processedSheets; the next sweep() will pick this sheet up correctly.
    if (window.location.href !== url) return;

    processSheet(sheet);
}

/**
 * Called by the APP_URL_UPDATE listener.
 * Resets per-chat state and sweeps all current sheets.
 * @param {string} newUrl - The resolved chat URL from the event payload.
 * @returns {void}
 */
function handleAppUrlUpdate(newUrl) {
    url = newUrl;
    processedSheets = new Set();
    sweep();
}

/**
 * Sweeps all current document.styleSheets on APP_URL_UPDATE.
 * Catches everything that accumulated while url was not set or stale.
 * @returns {Promise<void>}
 */
async function sweep() {
    const sheets = Array.from(document.styleSheets);
    const newStyleIds = [];
    const newStyles = [];

    for (const sheet of sheets) {
        if (processedSheets.has(sheet)) continue;

        // Skip our own archive style sheet.
        if (
            sheet.ownerNode instanceof HTMLElement &&
            sheet.ownerNode.id === "archiveStyle"
        ) {
            processedSheets.add(sheet);
            continue;
        }

        const hash = await Utils.createHashFromSheet(sheet);
        if (!hash) {
            // CORS-blocked or inaccessible — mark so we skip next time.
            processedSheets.add(sheet);
            continue;
        }

        processedSheets.add(sheet);

        if (sheet.ownerNode instanceof HTMLElement) {
            sheet.ownerNode.setAttribute("data-glh-hash", hash);
        }

        const isNew = !State.Scrape.knownHashes.has(hash);
        State.Scrape.knownHashes.add(hash);
        newStyleIds.push(hash);

        if (isNew) {
            const rules = Array.from(sheet.cssRules);
            const cssText = rules.map((r) => r.cssText).join("\n");
            if (cssText) newStyles.push({ styleId: hash, cssText });
        }
    }

    if (newStyleIds.length > 0) {
        await Db.saveStyles(url, { newStyleIds, newStyles });
    }
}

/**
 * Hashes and persists a single sheet. Used by the handleStyleNode() observer path.
 * @param {CSSStyleSheet} sheet
 * @returns {Promise<void>}
 */
async function processSheet(sheet) {
    if (processedSheets.has(sheet)) return;

    const hash = await Utils.createHashFromSheet(sheet);
    if (!hash) {
        // CORS-blocked or inaccessible — mark so we skip next time.
        processedSheets.add(sheet);
        return;
    }

    processedSheets.add(sheet);

    if (sheet.ownerNode instanceof HTMLElement) {
        sheet.ownerNode.setAttribute("data-glh-hash", hash);
    }

    const isNew = !State.Scrape.knownHashes.has(hash);
    State.Scrape.knownHashes.add(hash);

    // Array so that sweep() is also compatible with the same Db.saveStyles() call.
    const newStyleIds = [hash];
    const newStyles = /** @type {import("content/db.js").Style[]} */ ([]);

    if (isNew) {
        const rules = Array.from(sheet.cssRules);
        const cssText = rules.map((r) => r.cssText).join("\n");
        if (cssText) newStyles.push({ styleId: hash, cssText });
    }

    await Db.saveStyles(url, { newStyleIds, newStyles });
}

/**
 * Called by the styleObserver when a style element is removed from document.head.
 * @param {HTMLElement} el
 * @returns {void}
 */
export function handleStyleRemoved(el) {
    if (!(el instanceof HTMLStyleElement)) return;
    const hash = el.getAttribute("data-glh-hash");
    if (hash) {
        State.Scrape.knownHashes.delete(hash);
    }
}
