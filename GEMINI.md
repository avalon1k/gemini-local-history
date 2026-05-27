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
│   │   │   ├── menuActions.js # Decoupled CRUD business logic (DB ops & event dispatching)
│   │   │   ├── newChat.js     # Handles detection and triggers for new chat events
│   │   │   ├── scrapeTurn.js  # Intermediary processing for turn and style scraping
│   │   │   ├── search.js      # Integrates archive search on gemini's `/search` route
│   │   │   ├── sidebar.js     # Injects chats in sidebar and handles sidebar navigation
│   │   │   └── views.js       # Initial wrapper DOM setup, live->archive and archive->live swaps
│   │   ├── observers
│   │   │   ├── activity.js    # Observer checking native Gemini activity status (ON/OFF)
│   │   │   ├── app.js         # Observes `/app` routes for live chat stages
│   │   │   ├── global.js      # Observes persistent UI elements (sidebar, overlays, styles)
│   │   │   └── observers.js   # Master coordinator for observer registration and cleanup
│   │   ├── scrapers
│   │   │   ├── styleScraper.js # Scrapes and persists head stylesheets for style preservation
│   │   │   └── turnScraper.js  # Decoupled turn scraper (debounced question/answer extractor)
│   │   ├── db.js              # Dexie/IndexedDB schema
│   │   └── main.js            # Entry point; parses email and bootstraps lifecycle
│   ├── popup
│   │   ├── popup.css          # Styling for the extension action popup
│   │   ├── popup.html         # UI structure for the extension action popup
│   │   └── popup.js           # Rebranded popup UI toggles and activity state monitoring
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

14 directories, 42 files
```

---

### Coding styles

- JSDoc comments for all functions
- Always include `@returns {void}` for functions that do not return a value.
- Absolute paths for imports (relative to /src)
- Early returns instead of nested conditions whenever possible
- For "impossible" situations, add `// Defensive` comments, so it's clear the guard is optional. 
---

### 🛠 Project Status
- Current Phase: Refactoring for Architectural Resilience (step 2/2 of `refactor/architecture-v4`). Following Gemini's May 19, 2026 UI overhaul, we successfully recovered and refactored the extension's structure. Now we are making everything more maintainable and decoupled so future update cannot destroy the architecture again.

- Recent Milestones:
  - **Gemini May 19 UI Recovery**: Fixed sidebar injection to adapt to the new DOM hierarchy, updated selectors for Google's Angular components, and recovered style and turn scraping.
  - **Mutation-Driven Scrapers**: Introduced continuous head stylesheet scraping (`styleScraper.js`) and debounced turn scraping (`turnScraper.js`).
  - **Observer Modularization**: Split the monolithic `observers.js` into targeted observers under `src/content/observers/` coordinated by a master index.
  - **State Streamlining**: Cleaned up the global `State` object to only track shared cross-module properties, delegating private flags to local file scope.
  - **Popup Rebranding**: Overhauled the extension action popup UI, designed brand assets, and rebranded the extension to Gemini Local History (GLH).
- Stats: 2.7k LOC (JS, comments excluded) | ~320 hours invested.
- Stability: High. Scraping, styling preservation, sidebar integration, view swapping, and local IndexedDB search are all fully recovered, stabilized, and functional.
