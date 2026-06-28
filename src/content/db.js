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
 * @typedef {Object} NotebookChat
 * @property {number} timestamp
 * ---------NotebookChatData-----------
 * @property {string} url
 * @property {string} title          - First prompt title
 * @property {string} notebookTitle  - Captured from /notebook/<hash>
 * @property {string} email
 * @property {string[]} styleIds - Foreign keys -> styles.styleIds
 * @property {boolean} [pinned]
 */

/**
 * @typedef {Object} NotebookChatData
 * @property {string} url
 * @property {string} email
 * @property {string} title
 * @property {string} notebookTitle
 */

/*--------------------------------------------------*/

/**
 * @typedef {Dexie & {
 *   chats: Dexie.Table<Chat, string>,
 *   notebookChats: Dexie.Table<NotebookChat, string>,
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
    notebookChats: "url, email, timestamp",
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

    await db.transaction("rw", [db.chats, db.turns], async () => {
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

    await persistStats();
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
    if (!newStyleIds.length) return; // CHORE: is this defensive or necessary? Does caller also guard this?

    return await db.transaction(
        "rw",
        [db.chats, db.notebookChats, db.styles],
        async () => {
            // 1. Upsert new Style records (bulkPut avoids primary-key conflicts on
            //    processedSheets reset, where the same sheet is re-encountered).
            // CHORE: is this defensive or necessary? Can there ever be no hashes, but styles? I don't think so.
            if (newStyles.length > 0) {
                await db.styles.bulkPut(newStyles);
            }

            // 2. Merge hashes into the chat's styleIds array.
            let chat = await db.chats.get(url);
            let table = db.chats;
            if (!chat) {
                chat = await db.notebookChats.get(url);
                table = db.notebookChats;
            }

            if (!chat) return; // Defensive: chat record hasnt been created by saveChatTurn

            const merged = Array.from(
                new Set([...chat.styleIds, ...newStyleIds]),
            );
            await table.update(url, { styleIds: merged });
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

    chats.sort(pinnedAndTimestamps);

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
    let chat = await db.chats.get(url);
    if (!chat) {
        chat = await db.notebookChats.get(url);
    }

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
        await persistStats();
        return true;
    } catch {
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

    chats.sort(pinnedAndTimestamps);

    return chats;
}

/**
 * Helper: Sorts chats by pinned status, then timestamp descending.
 * @param {Chat} a
 * @param {Chat} b
 * @returns {number}
 */
export function pinnedAndTimestamps(a, b) {
    // 1. Pinned chats always float to the top
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;

    // 2. If both are pinned (or both are unpinned), sort newest-first
    if (a.timestamp > b.timestamp) return -1;
    if (a.timestamp < b.timestamp) return 1;

    return 0;
}

/**
 * Retrieves all turns stored in IndexedDB.
 * @returns {Promise<Turn[]>}
 */
export async function getAllTurns() {
    return await db.turns.toArray();
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Notebook Chat Functions
 * Mirror the chat equivalents but target db.notebookChats.
 * Turns are shared by url — getArchiveData() works for notebooks transparently.
 * ─────────────────────────────────────────────────────────────────────────────*/

/**
 * Saves or updates a notebook chat record and its current turn.
 * @param {NotebookChatData} chatData
 * @param {TurnData} turnData
 * @returns {Promise<void>}
 */
export async function saveNotebookChatTurn(chatData, turnData) {
    const now = Date.now();

    await db.transaction("rw", [db.notebookChats, db.turns], async () => {
        // 1. Update/Create NotebookChat Metadata
        const existingChat = await db.notebookChats.get(chatData.url);

        await db.notebookChats.put({
            url: chatData.url,
            timestamp: now,
            title: existingChat?.title || chatData.title,
            notebookTitle:
                existingChat?.notebookTitle || chatData.notebookTitle,
            email: chatData.email,
            styleIds: existingChat?.styleIds ?? [],
        });

        // 2. Upsert the Turn (shared turns table, same logic as saveChatTurn)
        const match = await db.turns
            .where("[url+turnIndex]")
            .equals([chatData.url, turnData.turnIndex])
            .first();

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

        // Prune stale future turns from edited prompt branches
        await db.turns
            .where("[url+turnIndex]")
            .between(
                [chatData.url, turnData.turnIndex + 1],
                [chatData.url, 999999],
            )
            .delete();
    });

    await persistStats();
}

/**
 * Returns the most recent notebook chat records for a specific email.
 * @param {number} limit
 * @param {string} email
 * @returns {Promise<NotebookChat[]>}
 */
export async function getRecentNotebookChatList(limit = 25, email) {
    const chats = await db.notebookChats.where("email").equals(email).toArray();
    chats.sort(pinnedAndTimestamps);
    return chats.slice(0, limit);
}

/**
 * Retrieves all notebook chats for a specific email sorted by pin state and timestamp descending.
 * @param {string} email - The user's Google account email.
 * @returns {Promise<NotebookChat[]>}
 */
export async function getAllNotebookChats(email) {
    const chats = await db.notebookChats.where("email").equals(email).toArray();
    chats.sort(pinnedAndTimestamps);
    return chats;
}

/**
 * Deletes a notebook chat record and all its turns.
 * @param {string} url
 * @returns {Promise<boolean>}
 */
export async function deleteFullNotebookChat(url) {
    try {
        await db.transaction("rw", [db.notebookChats, db.turns], async () => {
            await db.turns.where("url").equals(url).delete();
            await db.notebookChats.delete(url);
        });
        await persistStats();
        return true;
    } catch {
        return false;
    }
}

/**
 * Updates the local title of a notebook chat.
 * @param {string} url
 * @param {string} newTitle
 * @returns {Promise<boolean>}
 */
export async function updateNotebookChatTitle(url, newTitle) {
    const updated = await db.notebookChats.update(url, { title: newTitle });
    return updated > 0;
}

/**
 * Toggles the pinned state of a notebook chat.
 * @param {string} url
 * @returns {Promise<boolean>}
 */
export async function toggleNotebookPin(url) {
    const chat = await db.notebookChats.get(url);
    if (!chat) return false;
    const newPinnedState = !chat.pinned;
    await db.notebookChats.update(url, { pinned: newPinnedState });
    return newPinnedState;
}

/**
 * Clears all object stores. Called by the purge flow initiated from the popup.
 * Uses the IDB transaction as a cross-tab lock — only the first tab to acquire
 * rw on all stores will find data; subsequent tabs see empty tables and bail.
 * @returns {Promise<boolean>} true if data was deleted, false if already empty.
 */
export async function purgeAll() {
    let hadData = false;
    await db.transaction(
        "rw",
        [db.chats, db.notebookChats, db.turns, db.styles],
        async () => {
            const total =
                (await db.chats.count()) +
                (await db.notebookChats.count()) +
                (await db.turns.count()) +
                (await db.styles.count());
            if (total === 0) return;
            hadData = true;
            await Promise.all([
                db.chats.clear(),
                db.notebookChats.clear(),
                db.turns.clear(),
                db.styles.clear(),
            ]);
        },
    );
    if (hadData) await persistStats();
    return hadData;
}

/**
 * Returns total counts of all chats (regular + notebook) and turns across all accounts.
 * @returns {Promise<{chats: number, turns: number}>}
 */
export async function getStats() {
    const [chats, notebookChats, turns] = await Promise.all([
        db.chats.count(),
        db.notebookChats.count(),
        db.turns.count(),
    ]);
    return { chats: chats + notebookChats, turns };
}

/**
 * Persists current chat/turn counts to browser.storage.local so the popup
 * can read them without message passing or an open Gemini tab.
 * @returns {Promise<void>}
 */
async function persistStats() {
    const stats = await getStats();
    await browser.storage.local.set({ GLH_STATS: stats });
}

/**
 * Checks if a normal chat exists in the database.
 * @param {string} url
 * @returns {Promise<boolean>}
 */
export async function chatExists(url) {
    const chat = await db.chats.get(url);
    return Boolean(chat);
}

/**
 * Checks if a notebook chat exists in the database.
 * @param {string} url
 * @returns {Promise<boolean>}
 */
export async function notebookChatExists(url) {
    const chat = await db.notebookChats.get(url);
    return Boolean(chat);
}

/**
 * Retrieves a normal chat record by URL.
 * @param {string} url
 * @returns {Promise<Chat|undefined>}
 */
export async function getChat(url) {
    return await db.chats.get(url);
}

/**
 * Retrieves a notebook chat record by URL.
 * @param {string} url
 * @returns {Promise<NotebookChat|undefined>}
 */
export async function getNotebookChat(url) {
    return await db.notebookChats.get(url);
}
