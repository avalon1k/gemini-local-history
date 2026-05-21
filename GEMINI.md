# Project: Gemini Local History

## A Firefox extension that stores Gemini chats locally, designed specifically for users who keep Gemini Activity: OFF.

### Core Mission:
* Persistent History: Creates a local, read-only history layer since Gemini wipes "Activity OFF" chats after the session.
* IndexedDB Storage: Uses Dexie to store chats, turns, and hashed CSS styles.
* Native Integration: Injects local records directly into the Gemini sidebar and swaps the live chat stage for an archived view while preserving original styling.

---
```text
.
├── dist
├── docs
├── node_modules
├── public
│   └── assets
├── src
│   ├── background
│   │   └── background.js       # Listens for SPA URL changes and notifies content scripts
│   ├── content
│   │   ├── core
│   │   │   ├── customEvents.js # Internal event bus and cross-tab broadcasting
│   │   │   ├── lifecycle.js    # Extension lifecycle orchestrator (bootstrap/cleanup)
│   │   │   ├── logger.js       # Centralized logging registry
│   │   │   ├── router.js       # SPA navigation handling
│   │   │   ├── selectors.js    # Namespaced native Gemini and custom CSS selectors
│   │   │   ├── state.js        # Centralized and namespaced state registry
│   │   │   ├── templates.js    # HTML templates for injected extension components
│   │   │   └── utils.js        # Shared helpers (mutation observer class, hashing, DOM helpers)
│   │   ├── dom
│   │   │   ├── detector.js       # Detects node changes in observers.js; dispatches events
│   │   │   ├── finder.js         # Global DOM element finders
│   │   │   ├── relativeFinder.js # Scoped DOM element finders
│   │   │   └── viewStyles.js     # Injection/cleanup of archive view styles
│   │   ├── modules
│   │   │   ├── dialogs.js     # Sidebar action menu, delete/rename dialog scaffolding and listeners
│   │   │   ├── menuActions.js # Decoupled CRUD business logic (DB ops & event dispatching)
│   │   │   ├── scrapeTurn.js  # Scrapes turns and style sheets, adds them to DB
│   │   │   ├── sidebar.js     # Injects chats in sidebar and handles sidebar navigation
│   │   │   └── views.js       # Initial wrapper DOM setup, live->archive and archive->live swaps
│   │   ├── db.js              # Dexie/IndexedDB schema
│   │   ├── main.js            # Entry point; parses email and bootstraps lifecycle
│   │   └── observers.js       # Manages all app route/global observer lifecycles
│   ├── popup
│   │   ├── popup.css          # Styling for the extension action popup
│   │   ├── popup.html         # UI structure for the extension action popup
│   │   └── popup.js           # Logic for toggling extension status and monitoring activity
│   └── styles
│       ├── cdk-overlay-vendor-dump.css
│       ├── custom.css
│       ├── progress-bar-vendor-dump.css
│       ├── search-vendor-dump.css
│       └── sidebar-vendor-dump.css
├── GEMINI.md
├── jsconfig.json
├── manifest.json
├── package.json
├── package-lock.json
└── vite.config.js

12 directories, 35 files
```

---

### Coding styles

- JSDoc comments for all functions
- Always include `@returns {void}` for functions that do not return a value.
- Absolute paths for imports (relative to /src)
- Keep business logic inside of /modules
- Always write helper functions in order of usage (hoisting).
- Early returns instead of nested conditions whenever possible

---

### 🛠 Project Status
- Current Phase: The new May 19 2026 gemini update destroyed a lot. I am in a cleanup phase currently.
- Recent Milestones: Worked on and merged `refactor/architecture-v3`.
- Stats: 2k LOC (JS) | 300+ hours invested.
- Stability: most things still work, but scraping and sidebar are completely broken. View swapping  and search still work.
