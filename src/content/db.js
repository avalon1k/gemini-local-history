/* db.js */
import Dexie from "dexie";

/* ------------ Typedefs for Dexie -------------- */
/**
 * @typedef {Object} Chat
 * @property {number} timestamp
 * ---------ChatData-----------
 * @property {string} url
 * @property {string} title
 * @property {string} email
 * @property {string[]} styleIds - Foreign keys -> styles.styleIds
 */

/**
 * @typedef {Object} Turn
 * @property {number=} id
 * @property {string} url
 * @property {number} timestamp
 * ---------TurnData-----------
 * @property {string} outerHtml
 * @property {string} plaintext
 */

/**
 * @typedef {Object} Style
 * @property {string} styleId - primary key (content‑addressable)
 * @property {string} cssText
 */

/* ------------ Typedefs for Callers -------------- */
/**
 * @typedef {Object} ChatData
 * @property {string} url
 * @property {string} email
 * @property {string} title
 */

/**
 * @typedef {Object} TurnData
 * @property {string} outerHtml
 * @property {string} plaintext - <model-response> + <user-query>
 */

/**
 * @typedef {Object} StyleData
 * @property {string[]} newStyleIds - Each hash for each sheet matched this turn
 * @property {Style[]} newStyles - The new `Style`s to insert into IDB. Each object is one record.
 */

/*--------------------------------------------------*/

/**
 * @typedef {Dexie & {
 *   chats: Dexie.Table<Chat, string>,
 *   turns: Dexie.Table<Turn, number>,
 *   styles: Dexie.Table<Style, string>,
 * }} GeminiLocalHistoryDB
 */

/** @type {GeminiLocalHistoryDB} */
const db = /** @type {GeminiLocalHistoryDB} */ (
    new Dexie("GeminiLocalHistory")
);

db.version(1).stores({
    chats: "url, email, timestamp",
    turns: "++id, url, timestamp",
    styles: "styleId",
});

/**
 * Ensures the database is open before we start querying.
 * @returns {Promise<void>}
 */
export async function initDB() {
    if (!db.isOpen()) {
        await db.open();
    }
}

/**
 * @param {ChatData} chatData
 * @param {TurnData} turnData
 * @param {StyleData} styleData
 * @returns {Promise<void>}
 */
export async function saveChatTurn(chatData, turnData, styleData) {
    const now = Date.now();

    return await db.transaction(
        "rw",
        [db.chats, db.turns, db.styles],
        async () => {
            // 1. Add new Styles (only the ones we haven't seen before)
            if (styleData.newStyles.length > 0) {
                await db.styles.bulkAdd(styleData.newStyles);
            }

            // 2. Update/Create Chat Metadata
            const existingChat = await db.chats.get(chatData.url);

            // Merge hashes: old ones from IDB + new ones from this scrape
            const mergedStyleIds = existingChat
                ? Array.from(
                      new Set([
                          ...existingChat.styleIds,
                          ...styleData.newStyleIds,
                      ]),
                  )
                : styleData.newStyleIds;

            await db.chats.put({
                url: chatData.url,
                timestamp: now,
                title: existingChat?.title || chatData.title,
                email: chatData.email,
                styleIds: mergedStyleIds,
            });

            // 3. Add the Turn
            await db.turns.add({
                url: chatData.url,
                timestamp: now,
                outerHtml: turnData.outerHtml,
                plaintext: turnData.plaintext,
            });
        },
    );
}

/**
 * HELPER: Get most recent sidebar Records for a specific email
 * @param {number} limit
 * @param {string} email
 * @returns {Promise<Chat[]|undefined>}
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
 * Retrieves all archive data for a given URL.
 * @param {string} url
 * @returns {Promise<{turns: Turn[], styles: Style[]}>}
 */
export async function getArchiveData(url) {
    const chat = await db.chats.get(url);

    // This is mostly defensive (caller gets URL from a sidebar item's data attribute)
    if (!chat) return { turns: [], styles: [] };

    const [turns, styles] = await Promise.all([
        db.turns.where("url").equals(url).toArray(),
        db.styles.bulkGet(chat.styleIds),
    ]);

    return { turns, styles };
}

/**
 * @param {string} hash
 * @returns {Promise<boolean>}
 */
export async function styleExists(hash) {
    const count = await db.styles.where("styleId").equals(hash).count();
    return count > 0;
}

/**
 * HELPER: Delete Entire Chat
 * @param {string} url
 */
export async function deleteFullChat(url) {
    return await db.transaction("rw", [db.chats, db.turns], async () => {
        // For now, don't delete the stylesheets.
        // Maybe I will figure out some dependency system later.
        await db.turns.where("url").equals(url).delete();
        await db.chats.delete(url);
    });
}
