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
- Always include `@returns {void}` for functions that do not return a value.

---

# 🛠 Project Status
- **Current Phase**: Polishing & Refinement.
- **Stats**: 3k+ LOC | 130+ hours invested.
- **Stability**: Core features are stable; focus is on UX polish and edge-case handling.