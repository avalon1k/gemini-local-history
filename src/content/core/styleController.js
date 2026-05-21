/* core/styleController.js */
import * as Db from "content/db.js";
import * as Events from "content/core/customEvents.js";
import * as Utils from "content/core/utils.js";

/**
 * Manages continuous style scraping from document.head.
 *
 * Lifecycle:
 *  - Instantiated once in initGlobalObservers(). Never destroyed.
 *  - handleNode() is called by the Utils.watchElement() observer in observers.js.
 *  - handleAppUrlUpdate() is called by the APP_URL_UPDATE listener in observers.js.
 *  - Both the observer stop and the listener cleanup are pushed to globalCleanup,
 *    so scraping halts on extension disable or activity ON.
 *
 * Activation:
 *  - No-op until the first APP_URL_UPDATE fires (this.url is empty string).
 *  - On APP_URL_UPDATE: resets processedSheets, sets this.url, sweeps all
 *    current sheets (catching styles that accumulated pre-signal due to guard #2).
 *  - After that, handleNode() processes new <style> additions in real time.
 *
 * Guards (evaluated per sheet):
 *  1. Non-/app route  → mark as processed, skip linking.
 *  2. URL race        → skip entirely (do NOT mark processed; _sweep() catches it).
 */
export class StyleController {
    constructor() {
        /** @type {string} Active chat URL. Empty string = not yet initialized. */
        this.url = "";

        /**
         * Tracks sheets already processed this chat session.
         * Reset on each APP_URL_UPDATE to ensure new chats get full style coverage.
         * @type {Set<CSSStyleSheet>}
         */
        this.processedSheets = new Set();

        /**
         * All hashes ever seen in this browser session (never reset to save compute).
         * Used by getArchiveData() to skip re-injecting DOM-resident styles.
         * @type {Set<string>}
         */
        this.knownHashes = new Set();

        /** One-time init guard for APP_URL_UPDATE listener registration. */
        this.initialized = false;
    }

    /**
     * Registers the APP_URL_UPDATE listener. Safe to call multiple times —
     * the initialized guard prevents duplicate registration across extension
     * restart cycles (activity OFF → ON → OFF).
     * @returns {void}
     */
    init() {
        if (this.initialized) return;
        this.initialized = true;

        Events.listen(
            Events.Type.APP_URL_UPDATE,
            (/** @type {CustomEvent} */ { detail }) => {
                this.handleAppUrlUpdate(detail.url);
            },
        );
    }

    /**
     * Called by the Utils.watchElement() onAdded handler in observers.js.
     * Processes a newly added element in document.head if it is a <style> tag.
     * @param {HTMLElement} el
     * @returns {void}
     */
    handleNode(el) {
        if (!(el instanceof HTMLStyleElement)) return;

        // Skip our own injected archive style element.
        if (el.id === "archiveStyle") return;

        const sheet = el.sheet;
        if (!sheet) return;

        // Guard 1: non-/app route — mark processed so we don't reprocess on
        // re-entry, but do not link to any chat.
        if (!window.location.href.includes("/app")) {
            this.processedSheets.add(sheet);
            return;
        }

        // Guard 2: URL race — this.url is stale or not yet set. Do NOT add to
        // processedSheets; the next _sweep() will pick this sheet up correctly.
        if (window.location.href !== this.url) return;

        this._processSheet(sheet);
    }

    /**
     * Called by the APP_URL_UPDATE listener in observers.js.
     * Resets per-chat state and sweeps all current sheets.
     * @param {string} url - The resolved chat URL from the event payload.
     * @returns {void}
     */
    handleAppUrlUpdate(url) {
        this.url = url;
        this.processedSheets = new Set();
        this._sweep();
    }

    /**
     * Sweeps all current document.styleSheets on APP_URL_UPDATE.
     * Catches everything that accumulated while this.url was not set or stale
     * (i.e. sheets guard #2 held back during pre-signal streaming).
     * @returns {Promise<void>}
     */
    async _sweep() {
        const sheets = Array.from(document.styleSheets);
        const newStyleIds = [];
        const newStyles = [];

        for (const sheet of sheets) {
            if (this.processedSheets.has(sheet)) continue;

            // Skip our own archive style sheet.
            if (
                sheet.ownerNode instanceof HTMLElement &&
                sheet.ownerNode.id === "archiveStyle"
            ) {
                this.processedSheets.add(sheet);
                continue;
            }

            const hash = await Utils.createHashFromSheet(sheet);
            if (!hash) {
                // CORS-blocked or inaccessible — mark so we skip on future sweeps.
                this.processedSheets.add(sheet);
                continue;
            }

            this.processedSheets.add(sheet);

            const isNew = !this.knownHashes.has(hash);
            this.knownHashes.add(hash);
            newStyleIds.push(hash);

            if (isNew) {
                const rules = Array.from(sheet.cssRules);
                const cssText = rules.map((r) => r.cssText).join("\n");
                if (cssText) newStyles.push({ styleId: hash, cssText });
            }
        }

        if (newStyleIds.length > 0) {
            await Db.saveStyles(this.url, { newStyleIds, newStyles });
        }
    }

    /**
     * Hashes and persists a single sheet. Used by the handleNode() observer path.
     * @param {CSSStyleSheet} sheet
     * @returns {Promise<void>}
     */
    async _processSheet(sheet) {
        if (this.processedSheets.has(sheet)) return;

        const hash = await Utils.createHashFromSheet(sheet);
        if (!hash) {
            this.processedSheets.add(sheet);
            return;
        }

        this.processedSheets.add(sheet);

        const isNew = !this.knownHashes.has(hash);
        this.knownHashes.add(hash);

        const newStyleIds = [hash];
        const newStyles = /** @type {import("content/db.js").Style[]} */ ([]);

        if (isNew) {
            const rules = Array.from(sheet.cssRules);
            const cssText = rules.map((r) => r.cssText).join("\n");
            if (cssText) newStyles.push({ styleId: hash, cssText });
        }

        await Db.saveStyles(this.url, { newStyleIds, newStyles });
    }
}
