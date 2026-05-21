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
 * @property {number} turnIndex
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
 * @property {number} turnIndex
 */

/**
 * @typedef {Object} StyleData
 * @property {string[]} newStyleIds - Hashes to link to the chat record.
 * @property {Style[]} newStyles - Net-new `Style` records to insert into IDB.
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
    turns: "++id, url, timestamp, [url+turnIndex]",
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
 * @returns {Promise<void>}
 */
export async function saveChatTurn(chatData, turnData) {
    const now = Date.now();

    return await db.transaction("rw", [db.chats, db.turns], async () => {
        // 1. Update/Create Chat Metadata
        const existingChat = await db.chats.get(chatData.url);

        await db.chats.put({
            url: chatData.url,
            timestamp: now,
            title: existingChat?.title || chatData.title,
            email: chatData.email,
            styleIds: existingChat?.styleIds ?? [], // we set this in saveStyles()
        });

        // 2. Upsert the Turn
        const match = await db.turns
            .where("[url+turnIndex]")
            .equals([chatData.url, turnData.turnIndex])
            .first(); // this either returns the match, or undefined

        if (match) {
            await db.turns.update(match.id, {
                timestamp: now,
                outerHtml: turnData.outerHtml,
                promptText: turnData.promptText,
                responseText: turnData.responseText,
            });
        } else {
            await db.turns.add({
                url: chatData.url,
                turnIndex: turnData.turnIndex,
                timestamp: now,
                outerHtml: turnData.outerHtml,
                promptText: turnData.promptText,
                responseText: turnData.responseText,
            });
        }
        // <------ FUTURE PROOF GUARD (not necessary now) ------------------------------------------>
        // Prune any stale future turns from edited prompt branches
        await db.turns
            .where("[url+turnIndex]")
            .between(
                [chatData.url, turnData.turnIndex + 1],
                [chatData.url, 999999], // practical infinity
            )
            .delete();
        // <-------------------------------------------------------------------------------------->
    });
}

/**
 * Persists new style records and links their hashes to a chat record.
 * Called exclusively by StyleController — never by the turn scraping path.
 * Uses bulkPut to safely handle hashes that already exist in the styles table
 * (e.g. after processedSheets resets on a new chat).
 * @param {string} url
 * @param {StyleData} styleData
 * @returns {Promise<void>}
 */
export async function saveStyles(url, { newStyleIds, newStyles }) {
    if (!newStyleIds.length) return; // TODO: is this defensive or necessary? Does caller also guard this?

    return await db.transaction("rw", [db.chats, db.styles], async () => {
        // 1. Upsert new Style records (bulkPut avoids primary-key conflicts on
        //    processedSheets reset, where the same sheet is re-encountered).
        // TODO: is this defensive or necessary? Can there ever be no hashes, but styles? I don't think so.
        if (newStyles.length > 0) {
            await db.styles.bulkPut(newStyles);
        }

        // 2. Merge hashes into the chat's styleIds array.
        const chat = await db.chats.get(url);
        if (!chat) return; // Defensive: chat record hasnt been created by saveChatTurn

        const merged = Array.from(new Set([...chat.styleIds, ...newStyleIds]));
        await db.chats.update(url, { styleIds: merged });
    });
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
 * Filters styleIds against knownHashes (styles already in the DOM this session)
 * and only fetches + returns the ones that need to be re-injected.
 * This significantly optimizes CSSOM parsing on view swaps
 *
 * @param {string} url
 * @param {Set<string>} knownHashes - From StyleController.knownHashes.
 * @returns {Promise<{turns: Turn[], styles: Style[]}>}
 */
export async function getArchiveData(url, knownHashes) {
    const chat = await db.chats.get(url);

    // This is mostly defensive (caller gets URL from a sidebar item's data attribute)
    if (!chat) return { turns: [], styles: [] }; // safe (caller guards length)

    // Only fetch styles that are NOT already in the DOM this session.
    const missingIds = chat.styleIds.filter((id) => !knownHashes.has(id));

    const [turns, styles] = await Promise.all([
        db.turns.where("url").equals(url).toArray(),
        db.styles.bulkGet(missingIds),
    ]);

    // Sort turns by turnIndex (with fallback to creation order id for v1 backward compatibility)
    turns.sort((a, b) => a.turnIndex - b.turnIndex);

    return { turns, styles };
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
