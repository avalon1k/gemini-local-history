# Project: Gemini Local History

## A Firefox extension that stores Gemini chats locally, designed specifically for users who keep Gemini Activity: OFF.

### Core Mission:

- Persistent History: Creates a local, read-only history layer since Gemini wipes "Activity OFF" chats after the session.
- IndexedDB Storage: Uses Dexie to store chats, turns, and hashed CSS styles.
- Native Integration: Injects local records directly into the Gemini sidebar and swaps the live chat stage for an archived view while preserving original styling.

---

```bash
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
│   │   │   ├── events.js       # Internal event bus and cross-tab broadcasting
│   │   │   ├── logger.js       # Centralized logging registry
│   │   │   ├── router.js       # SPA navigation handling
│   │   │   ├── selectors.js    # Namespaced native Gemini and custom CSS selectors
│   │   │   ├── state.js        # Centralized and namespaced state registry (cross-module properties only)
│   │   │   ├── templates.js    # HTML templates for injected extension components
│   │   │   └── utils.js        # Shared helpers (mutation observer, hashing, DOM helpers)
│   │   ├── dom
│   │   │   ├── detector.js       # Detects node changes in observers; dispatches events
│   │   │   ├── finder.js         # Global DOM element finders
│   │   │   ├── relativeFinder.js # Scoped DOM element finders
│   │   │   └── viewStyles.js     # Injection/cleanup of archive view styles
│   │   ├── modules
│   │   │   ├── dialogs.js     # Sidebar action menu, delete/rename dialog scaffolding and listeners
│   │   │   ├── globalClick.js # Captured clicks on elements that refresh page state without route changes
│   │   │   ├── menuActions.js # Decoupled CRUD business logic (DB ops & event dispatching)
│   │   │   ├── scrapeTurn.js  # Builds chat and turn data and saves to DB
│   │   │   ├── search.js      # Integrates archive search on Gemini's `/search` route
│   │   │   ├── sidebar.js     # Injects chats in sidebar and handles sidebar navigation and sections
│   │   │   └── views.js       # Initial wrapper DOM setup, live->archive and archive->live swaps
│   │   ├── observers
│   │   │   ├── activity.js    # Observer checking native Gemini activity status (ON/OFF)
│   │   │   ├── app.js         # Observes `/app` routes for live chat stages
│   │   │   ├── global.js      # Observes persistent UI elements (sidebar, overlays, styles)
│   │   │   └── observers.js   # Master coordinator for observer registration and cleanup
│   │   ├── scrapers
│   │   │   ├── notebookScraper.js # Captures/stores metadata and content for notebook-style chats (signal)
│   │   │   ├── styleScraper.js    # Scrapes and persists head stylesheets for style preservation
│   │   │   └── turnSignal.js      # Orchestrates turn detection and signaling for scraping
│   │   ├── db.js              # Dexie/IndexedDB schema
│   │   ├── lifecycle.js       # Extension lifecycle orchestrator (start/cleanup)
│   │   └── main.js            # Entry point; parses email and bootstraps lifecycle
│   ├── popup
│   │   ├── popup.css          # Styling for the extension action popup
│   │   ├── popup.html         # UI structure for the extension action popup
│   │   └── popup.js           # Popup UI: extension toggle, live stats display, and purge button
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
└── vite.config.js

15 directories, 62 files
```

---

### Coding styles

- ALWAYS verify your edits by running: `npm run verify`.
- JSDoc comments for all file scope functions and variables (except arrow functions).
- Always include `@returns {void}` for functions that do not return a value.
- Absolute paths for imports (relative to /src).
- Early returns instead of nested conditions whenever possible.
- For "impossible" situations, add `// Defensive` comments, so it's clear the guard is optional.
- When you make edits, please preserve all existing comments verbatim unless the are legacy.
- I write all of my issues inline. All issues are prefixed with "TODO".
- I prefer Boolean() over `!!`

---

### 🛠 Project Status

- Current Phase: Popup Polish & Stability. Core feature set is complete and stable. Recent work has focused on the popup UI (stats, purge), fixing notebook/activity edge cases, and surface-level polish.

- Recent Milestones (newest to oldest):
    - **Popup Stats & Purge**: Redesigned popup to be NEW a midnight palette with live chat/turn counts (cached in `browser.storage.local` via `db.js::persistStats()`) and a Purge button with confirmation modal that clears all IndexedDB data, re-renders the sidebar, and syncs the reset across tabs.
    - **Notebook & [LIVE] Badge Fixes**: Fixed notebook archive views not rendering and [LIVE] badge not clearing correctly after navigating away from a notebook chat via "New Chat".
    - **Activity Sync Fix**: Simplified activity detection logic and fixed edge cases in lifecycle bootstrap/cleanup syncing.
    - **Sidebar "New Chat" Button Restoration**: Restored native "New chat" button behavior during archived views by dynamically toggling `inert`/`disabled` attributes and intercepting click propagation to bypass the confirmation dialog without utilizing mutation observers.
    - **Notebook Chat Support**: Implemented custom IndexedDB schema updates, scraping logic (`notebookScraper.js`), automated title capture, 3-dot action menu rendering, and navigation handling for Gemini's notebook-style interface.
    - **Architectural Overhaul**: Decomposed monolithic observers into isolated domains (`app`, `global`, `activity`) coordinated by an `AbortController`-backed event bus (`events.js`). Cleaned up global state to prevent race conditions and memory leaks.
    - **Gemini May 19 UI Overhaul Recovery**: Successfully recovered from Google's major UI update by adapting the sidebar injection points, updating native Angular selectors, and restoring stable stylesheet and turn-scraping logic.
    - **Full-Text Archive Search & Styling Fix**: Integrated IndexedDB-powered local search on Gemini's `/search` route, and fixed a major styling bug by transitioning style scraping to a robust multi-sheet capture system.
    - **UI Polish & Navigation Polish**: Added a flashing "Live" badge and green left-borders on live view items, persisted `<expandable-section>` sidebar states in local storage, and introduced a unified click interceptor (`globalClick.js`) to stabilize `/app -> /app` transitions.
    - **Rebranding & Activity Syncing**: Redesigned the extension popup UI with a Tokyo Night-inspired palette, designed custom brand SVGs, rebranded to GLH (Gemini Local History), and implemented automatic bootstrap/cleanup lifecycle hooks tied directly to Gemini's Activity status (ON/OFF).

---

### Additional

- Stats: ~4k LOC (JS, comments excluded) | ~460 hours invested.
- Stability: High. Scraping, styling preservation, sidebar integration, view swapping, notebook chat integration, and local IndexedDB search are all fully recovered, stabilized, and functional.
  Architecture is in an end-game state. No more big refactors necessary.
- Future: fix known bugs (TODOs) and add few more features (dynamic sidebar scroll, bulk-delete, download/export, initial onboarding overlay).
