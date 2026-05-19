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
 * @property {boolean} [pinned] - Indicates if the chat is pinned
 */

/**
 * @typedef {Object} Turn
 * @property {number=} id
 * @property {string} url
 * @property {number} timestamp
 * ---------TurnData-----------
 * @property {string} outerHtml
 * @property {string} promptText
 * @property {string} responseText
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
 * @property {string} promptText
 * @property {string} responseText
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
                promptText: turnData.promptText,
                responseText: turnData.responseText,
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
    const chats = await db.chats.where("email").equals(email).toArray();

    chats.sort((a, b) => {
        // 1. Pinned chats always float to the top
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;

        // 2. If both are pinned (or both are unpinned), sort newest-first
        if (a.timestamp > b.timestamp) return -1;
        if (a.timestamp < b.timestamp) return 1;

        return 0;
    });

    return chats.slice(0, limit);
}

/**
 * Retrieves all archive data for a given URL.
 * @param {string} url
 * @returns {Promise<{turns: Turn[], styles: Style[]}>}
 */
export async function getArchiveData(url) {
    const chat = await db.chats.get(url);

    // OPTIMIZE: This is causing 1-2s of noticeable delay.
    // we should not be returning styles that already exist in the DOM.
    // Make this only return the `styles` that are NOT currently in the DOM.
    // We will have to use createHashFromSheet() -> only bulkGet() hashes that are inside `chat` and NOT found in DOM.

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
 * @returns {Promise<boolean>}
 */
export async function deleteFullChat(url) {
    try {
        await db.transaction("rw", [db.chats, db.turns], async () => {
            // For now, don't delete the stylesheets.
            // Maybe I will figure out some dependency system later.
            await db.turns.where("url").equals(url).delete();
            await db.chats.delete(url);
        });
        return true;
    } catch (error) {
        console.error(
            "Gemini Local History: Failed to delete chat with URL: ",
            url,
            error,
        );
        return false;
    }
}

/**
 * Toggles the pinned state of a chat.
 * @param {string} url
 * @returns {Promise<boolean>}
 */
export async function togglePin(url) {
    const chat = await db.chats.get(url);
    if (!chat) return false;

    const newPinnedState = !chat.pinned;
    await db.chats.update(url, { pinned: newPinnedState });

    return newPinnedState;
}

/**
 * Updates the title of a specific chat.
 * @param {string} url
 * @param {string} newTitle
 * @returns {Promise<boolean>}
 */
export async function updateTitle(url, newTitle) {
    const updated = await db.chats.update(url, { title: newTitle });
    return updated > 0;
}

/**
 * Retrieves all chats for a specific email sorted by pin state and timestamp descending.
 * @param {string} email - The user's Google account email.
 * @returns {Promise<Chat[]>}
 */
export async function getAllChats(email) {
    const chats = await db.chats.where("email").equals(email).toArray();

    chats.sort((a, b) => {
        // 1. Pinned chats always float to the top
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;

        // 2. If both are pinned (or both are unpinned), sort newest-first
        if (a.timestamp > b.timestamp) return -1;
        if (a.timestamp < b.timestamp) return 1;

        return 0;
    });

    return chats;
}

/**
 * Retrieves all turns stored in IndexedDB.
 * @returns {Promise<Turn[]>}
 */
export async function getAllTurns() {
    return await db.turns.toArray();
}
