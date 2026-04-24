/* db.js */
import Dexie from "dexie";

/**
 * @typedef {Object} ChatRecord
 * @property {string} url
 * @property {string} title
 * @property {number} timestamp
 * @property {string|null} fingerprint
 */

/**
 * @typedef {Object} ChatEntry
 * @property {number=} id
 * @property {string} chatUrl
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
 * entries: Auto-incrementing ID. Indexed by chatUrl (Foreign Key) and timestamp.
 * styleBundles: Primary key is fingerprint.
 */
db.version(1).stores({
    // LAW: 1st is Primary, others are Indexes
    chats: "url, timestamp, fingerprint",
    entries: "++id, chatUrl, timestamp",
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
 * Updates the chat metadata (title/timestamp/fingerprint) and adds a new entry record.
 * @param {string} url - current window.location.href
 * @param {string} title - First 15-30 chars of the prompt
 * @param {TurnData} data - { prompt, response, outerHtml, plaintext }
 * @param {string|null} fingerprint
 */
export async function saveChatTurn(url, title, data, fingerprint = null) {
    const now = Date.now();

    return await db.transaction("rw", [db.chats, db.entries], async () => {
        const existingChat = await db.chats.get(url);

        await db.chats.put({
            url,
            title: existingChat?.title || title,
            timestamp: now,
            fingerprint: existingChat?.fingerprint || fingerprint || null,
        });

        await db.entries.add({
            /* ++id is automatically added by dexie. */
            chatUrl: url, // index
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
 * HELPER: Get Fingerprint by URL
 * Keeps fingerprint access abstracted behind the DB layer.
 * @param {string} url
 * @returns {Promise<string|null>}
 */
async function getChatFingerprint(url) {
    const chat = await db.chats.get(url);
    return chat?.fingerprint || null;
}

/**
 * HELPER: Get Style Bundle by Fingerprint
 * @param {string} url
 * @returns {Promise<StyleBundle|undefined|null>}
 */
export async function getStyleBundle(url) {
    const fingerprint = await getChatFingerprint(url);
    if (!fingerprint) return null;

    return await db.styleBundles.get(fingerprint);
}

/**
 * HELPER: Get Sidebar Records
 * Fetches only the metadata for the sidebar list.
 * @param {number} limit
 * @returns {Promise<ChatRecord[]>}
 */
export async function getRecentChatList(limit = 25) {
    return await db.chats.orderBy("timestamp").reverse().limit(limit).toArray();
}

/**
 * HELPER: Get Full Conversation
 * Fetches all entries linked to a specific URL for the Archive View.
 * @param {string} url
 * @returns {Promise<ChatEntry[]>}
 */
export async function getChatEntries(url) {
    return await db.entries.where("chatUrl").equals(url).sortBy("timestamp");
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
        await db.entries.where("chatUrl").equals(url).delete();
        await db.chats.delete(url);
    });
}
