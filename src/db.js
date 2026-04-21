// import Dexie from "../lib/dexie.min.js";

export const db = new Dexie("GeminiLocalHistory");

/**
 * SCHEMA DEFINITION
 * chats: Primary key is the URL. Indexed by timestamp for sidebar sorting.
 * entries: Auto-incrementing ID. Indexed by chatUrl (Foreign Key) and timestamp.
 */
db.version(1).stores({
    // LAW: 1st is Primary, others are Indexes
    chats: "url, timestamp",
    entries: "++id, chatUrl, timestamp",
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
 * Updates the chat metadata (title/timestamp) and adds a new entry record.
 * @param {string} url - current window.location.href
 * @param {string} title - First 15-30 chars of the prompt
 * @param {Object} data - { prompt, response, innerHtml, plaintext }
 */
export async function saveChatTurn(url, title, data) {
    const now = Date.now();

    return await db.transaction("rw", [db.chats, db.entries], async () => {
        // 1. Update or Create the Chat Metadata
        // Using put() performs an "upsert" based on the primary key (url)
        await db.chats.put({
            url: url, // primary key
            title: title, // index
            timestamp: now, // index
        });

        // 2. Add the individual message turn
        await db.entries.add({
            /* ++id is automatically added by dexie. */
            chatUrl: url, // primary key (unique pointer)
            timestamp: now, // index (tag)

            /* actual data */
            prompt: data.prompt,
            response: data.response,
            innerHtml: data.innerHtml,
            plaintext: data.plaintext || "",
        });
    });
}

/**
 * HELPER: Get Sidebar Records
 * Fetches only the metadata for the sidebar list.
 */
export async function getRecentChatList(limit = 25) {
    return await db.chats.orderBy("timestamp").reverse().limit(limit).toArray();
}

/**
 * HELPER: Get Full Conversation
 * Fetches all entries linked to a specific URL for the Archive View.
 */
export async function getChatEntries(url) {
    return await db.entries.where("chatUrl").equals(url).sortBy("timestamp");
}

/**
 * HELPER: Delete Entire Chat
 */
export async function deleteFullChat(url) {
    return await db.transaction("rw", [db.chats, db.entries], async () => {
        await db.entries.where("chatUrl").equals(url).delete();
        await db.chats.delete(url);
    });
}
