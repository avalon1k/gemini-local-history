# AGENTS.md

## Project: Gemini Local History
A Firefox extension that provides a **local, read-only history layer** for Gemini, specifically for users with **Gemini Activity: OFF**.

### Key Architectural Concepts
* **Event-Driven:** Communicates via a custom event bus (`src/content/core/customEvents.js`) to decouple DOM detection from business logic.
* **View Swapping:** Toggles visibility between `#liveView` (native Gemini) and `#archiveView` (cloned structure) within the same tab.
* **Content-Addressable Styles:** CSS stylesheets are hashed and shared across records in IndexedDB to minimize storage footprint.
* **Identity Awareness:** Scrapes user email to isolate history per Google account.
* **DOM Selectors:** Unstable selectors are centralized in `src/content/core/selectors.js`.
