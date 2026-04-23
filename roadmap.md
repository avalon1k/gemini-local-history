# Current State
- **Polished UI** is the next goal.
- The core MVP **works** for normal usage, though edge cases haven’t been fully tested.
- Known bugs exist, but the main functionality is solid.

---

# Remaining Issues / First‑Priority Features *(unordered)*

- UI right‑padding issue  
- Avatar not rendering  
- Clean up sidebar CSS (remove hard‑coded values or add mobile‑specific rules)  
- Test all URL handling / browser back‑forward edge cases  
- Test browser refresh and “New Chat” scenarios (prevent stale state, URL mismatches)  
- Add a delete button for archived chats (with selection checkboxes for bulk delete)  
- Verify sidebar with activity **ON** (ensure “Local History” appears **below** the “Chats” heading)  
- Test long and formatted chats in `#archiveView` (spacing, alignment, code blocks, math symbols, etc)  
- need to separate chats from different users And, Need DB refactor:
    `chats: (userId, url)`,
    `entries: (userId, chatUrl, timestamp)`
- archive chat name does not update top chat bar (my stylus css hides it)

---

# Potential Future Features *(unordered)*

- **Search bar** in the sidebar (below header, above chat items) that queries plaintext in the DB and displays matching chats.  
- **Vertical timeline** on the right side of `#liveView` and `#archiveView` to jump to each `<user-query>` element.  
- **Folder organization** for archived chats.  
- **Bulk‑delete** via mouse‑down selection rather than clicking each checkbox.  
- Custom **copy‑text** buttons in `#archiveView` for easier copying.  

---

