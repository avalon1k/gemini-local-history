/* db.js */
import Dexie from "dexie";

/**
 * @typedef {Object} ChatRecord
 * @property {string} url
 * @property {string} title
 * @property {string} email
 * @property {number} timestamp
 * @property {string|null} fingerprint
 */

/**
 * @typedef {Object} ChatEntry
 * @property {number=} id
 * @property {string} url
 * @property {number} timestamp
 * @property {string} prompt
 * @property {string} response
 * @property {string} outerHtml
 * @property {string} plaintext
 */

/**
 * @typedef {Object} StyleBundle
 * @property {string} fingerprint
 * @property {string} cssText
 */

/**
 * @typedef {Object} TurnData
 * @property {string} prompt
 * @property {string} response
 * @property {string} outerHtml
 * @property {string=} plaintext
 */

/**
 * @typedef {Dexie & {
 *   chats: Dexie.Table<ChatRecord, string>,
 *   entries: Dexie.Table<ChatEntry, number>,
 *   styleBundles: Dexie.Table<StyleBundle, string>
 * }} GeminiLocalHistoryDB
 */

/** @type {GeminiLocalHistoryDB} */
const db = /** @type {GeminiLocalHistoryDB} */ (
    new Dexie("GeminiLocalHistory")
);

/**
 * SCHEMA DEFINITION
 * chats: Primary key is the URL. Indexed by timestamp and fingerprint.
 * entries: Auto-incrementing ID. Indexed by url (Foreign Key) and timestamp.
 * styleBundles: Primary key is fingerprint.
 */
db.version(1).stores({
    // LAW: 1st is Primary, others are Indexes
    chats: "url, email, timestamp, fingerprint, title", // NOTE: title is for a future searching feature
    entries: "++id, url, timestamp",
    styleBundles: "fingerprint",
});

/**
 * Ensures the database is open before we start querying.
 */
export async function initDB() {
    if (!db.isOpen()) {
        return await db.open();
    }
}

/**
 * HELPER: Save a new Turn
 * Updates the chat metadata and adds a new entry record.
 * @param {string} url - current window.location.href
 * @param {string} title - First 15-30 chars of the prompt
 * @param {string} email - the current email found in the profilePic's aria-label
 * @param {TurnData} data - { prompt, response, outerHtml, plaintext }
 * @param {string|null} fingerprint
 */
export async function saveChatTurn(
    url,
    email,
    title,
    data,
    fingerprint = null,
) {
    const now = Date.now();

    return await db.transaction("rw", [db.chats, db.entries], async () => {
        const existingChat = await db.chats.get(url);

        await db.chats.put({
            url, // index
            timestamp: now, // index
            fingerprint: existingChat?.fingerprint || fingerprint || null, // index
            title: existingChat?.title || title, // index
            email, // index
        });

        await db.entries.add({
            /* ++id is automatically added by dexie. */
            url, // index
            timestamp: now, // index

            /* actual data */
            prompt: data.prompt,
            response: data.response,
            outerHtml: data.outerHtml,
            plaintext: data.plaintext || "",
        });
    });
}

/**
 * HELPER: Save Style Bundle if Missing
 * @param {string} fingerprint
 * @param {string} cssText
 * @returns {Promise<StyleBundle>}
 */
export async function saveStyleBundle(fingerprint, cssText) {
    const existing = await db.styleBundles.get(fingerprint);
    if (existing) return existing;

    const record = { fingerprint, cssText };
    await db.styleBundles.put(record);
    return record;
}

/**
 * Check if the current fingerprint's styleBundle exists in the DB
 * @param {string} fingerprint
 * @returns {Promise<boolean>}
 */
export async function styleBundleExists(fingerprint) {
    // .count() is much faster than .get() for existence checks
    const count = await db.styleBundles
        .where("fingerprint")
        .equals(fingerprint)
        .count();
    return count > 0;
}

/**
 * HELPER: Get Style Bundle by Fingerprint
 * @param {string} fingerprint
 * @returns {Promise<StyleBundle|undefined>}
 */
export async function getStyleBundle(fingerprint) {
    return await db.styleBundles.get(fingerprint);
}

/**
 * HELPER: Get most recent sidebar Records for a specific email
 * @param {number} limit
 * @param {string} email
 * @returns {Promise<ChatRecord[]>}
 */
export async function getRecentChatList(limit = 25, email) {
    return await db.chats
        .where("email")
        .equals(email)
        .reverse() // ascending order
        .sortBy("timestamp") // sort by most recent
        .then((chats) => chats.slice(0, limit)); // Limit the results
}

/**
 * HELPER: Get Full Conversation
 * Fetches all entries linked to a specific URL for the Archive View.
 * @param {string} url
 * @returns {Promise<ChatEntry[]>}
 */
export async function getChatEntries(url) {
    return await db.entries.where("url").equals(url).sortBy("timestamp");
}

/**
 * HELPER: Get Chat Metadata by URL
 * @param {string} url
 * @returns {Promise<ChatRecord|undefined>}
 */
export async function getChat(url) {
    return await db.chats.get(url);
}

/**
 * HELPER: Delete Entire Chat
 * @param {string} url
 */
export async function deleteFullChat(url) {
    return await db.transaction("rw", [db.chats, db.entries], async () => {
        await db.entries.where("url").equals(url).delete();
        await db.chats.delete(url);
    });
}
