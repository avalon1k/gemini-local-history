# Project: Gemini Local History

## A Firefox extension that stores **Gemini chats locally**, designed specifically for users who keep **Gemini Activity: OFF**.

### **Core Mission:**
* **Persistent History:** Creates a **local, read-only history layer** since Gemini wipes "Activity OFF" chats after the session.
* **IndexedDB Storage:** Uses **Dexie** to store chats, turns, and hashed CSS styles.
* **Native Integration:** Injects local records directly into the Gemini sidebar and swaps the live chat stage for an archived view while preserving original styling.

---

# Coding styles

- Absolute paths for imports (relative to /src)
- Keep business logic inside of /modules
- `@returns {void}` for empty return JSDoc comments.

---

# Project Status

- Polishing phase (3k+ LOC, 120+ hours in, core features stable)
