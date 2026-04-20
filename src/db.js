import Dexie from "../lib/dexie.min.js";

// Initialize the Database
export const db = new Dexie("GeminiLocalHistory");

/**
 * SCHEMA DEFINITION
 * primary key: url (the unique Gemini hash/path)
 * indexes: timestamp (for sorting), title (for showing in the sidebar)
 */
db.version(1).stores({
  chats: "url, timestamp, title",
});

/**
 * HELPER: Save or Update a Chat
 * @param {string} url - The current window.location.href
 * @param {string} title - The first few words of the prompt
 * @param {Object} entry - { prompt: string, response: string }
 */
export async function saveChatEntry(url, title, entry) {
  return await db.transaction("rw", db.chats, async () => {
    const existing = await db.chats.get(url);

    if (existing) {
      // Append to existing conversation
      await db.chats.update(url, {
        entries: [...existing.entries, entry],
        timestamp: Date.now(), // Update timestamp to bring it to the top
      });
    } else {
      // Create new record
      await db.chats.add({
        url: url,
        title: title,
        timestamp: Date.now(),
        entries: [entry],
        plaintext: "", // Placeholder for future search indexing
      });
    }
  });
}

/**
 * HELPER: Fetch Recent Chats for Sidebar
 * @param {number} limit - How many records to pull
 */
export async function getRecentChats(limit = 20) {
  return await db.chats.orderBy("timestamp").reverse().limit(limit).toArray();
}

/**
 * HELPER: Delete Chat
 * @param {string} url - Primary key
 */
export async function deleteChat(url) {
  return await db.chats.delete(url);
}
