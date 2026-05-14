# Project: Gemini Local History

## A Firefox extension that stores Gemini chats locally, designed specifically for users who keep Gemini Activity: OFF.

### Core Mission:
* Persistent History: Creates a local, read-only history layer since Gemini wipes "Activity OFF" chats after the session.
* IndexedDB Storage: Uses Dexie to store chats, turns, and hashed CSS styles.
* Native Integration: Injects local records directly into the Gemini sidebar and swaps the live chat stage for an archived view while preserving original styling.

---
```text
gemini-local-history
├── dist
├── docs
├── node_modules
├── src
│   ├── background
│   │   └── background.js       # Listens for SPA URL changes and notifies content scripts
│   ├── content
│   │   ├── core
│   │   │   ├── customEvents.js # Internal event bus and cross-tab broadcasting
│   │   │   ├── router.js       # SPA navigation handling
│   │   │   ├── selectors.js    # All native Gemini CSS selectors
│   │   │   ├── state.js        # Central session state (processed turns, email, etc.)
│   │   │   ├── templates.js    # HTML templates for injected extension components
│   │   │   └── utils.js        # Shared helpers (mutation observer class, hashing, DOM helpers)
│   │   ├── dom
│   │   │   ├── detector.js       # Detects node changes in observers.js; dispatches events
│   │   │   ├── extractStyles.js  # Logic for scraping and hashing CSS from the page
│   │   │   ├── finder.js         # Global DOM element finders
│   │   │   ├── relativeFinder.js # Scoped DOM element finders
│   │   │   └── viewStyles.js     # Injection/cleanup of archive view styles
│   │   ├── modules
│   │   │   ├── newChat.js    # "New Chat" button handling
│   │   │   ├── scrapeTurn.js # Scrapes turns and style sheets, adds them to DB
│   │   │   ├── sidebar.js    # Injects chats in sidebar and handles sidebar navigation
│   │   │   └── views.js      # Initial wrapper DOM setup, live->archive and archive->live swaps
│   │   ├── db.js             # Dexie/IndexedDB schema
│   │   ├── main.js           # Entry point; inits DB, and listens for url route changes
│   │   └── observers.js      # THE ORCHESTRATOR; manages all app route/global observer lifecycles
│   └── styles
│       ├── cdk-overlay-vendor-dump.css
│       ├── custom.css
│       ├── progress-bar-vendor-dump.css
│       └── sidebar-vender-dump.css
├── GEMINI.md
├── jsconfig.json
├── manifest.json
├── package.json
├── package-lock.json
└── vite.config.js

11 directories, 29 files
```

---

### Coding styles

- JSDoc comments for all functions
- Always include `@returns {void}` for functions that do not return a value.
- Absolute paths for imports (relative to /src)
- Keep business logic inside of /modules

---

### 🛠 Project Status
- Current Phase: Polishing & Refinement.
- Stats: 3k+ LOC | 130+ hours invested.
- Stability: Core features are stable; focus is on UX polish and edge-case handling.
