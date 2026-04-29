## Project: Gemini Local History

A Firefox extension that stores **Gemini chats locally** for use with **Gemini Activity: OFF**.

Main purpose:

* Gemini Activity OFF only keeps chats temporarily
* this extension creates a **local, read-only history layer**
* chats are stored in IndexedDB and displayed in the Gemini sidebar
* archived chats can be reopened in a native-looking read-only view

---
```bash
/gemini-local-history
│
├──/dist
│  └──content.js            # bundled content script output from Vite
├──/src
│  ├──/content
│  │  ├──extractStyles.js    # captures Gemini styling needed to display archived turns faithfully
│  │  ├──main.js             # installs URL bridge, initializes DB, renderer, sidebar, observer
│  │  ├──observer.js         # watches Gemini DOM for completed responses and saves turns
│  │  ├──renderer.js         # owns live/archive view switching via "gemini-history-swap" events
│  │  ├──scrapeTurn.js       # extracts completed Gemini turn DOM/content for local persistence
│  │  ├──sidebar.js          # injects "Local History" sidebar UI and archive navigation
│  │  └──urlEventBridge.js   # patches History API/popstate to reset archive view when Gemini navigates home
│  ├──db.js                  # IndexedDB/Dexie schema. Chat, turn, and style-bundle read/write ADT interfaces
│  ├──/styles
│  │  └──inject.css          # injected sidebar/archive/read-only UI styles
│  ├──t.css                  # scratch CSS/debug dump; not core extension code
│  └──t.html                 # scratch DOM/debug dump; not core extension code
│
├──.gitignore                # ignored build artifacts, dependencies, and local files
├──.prettierrc               # formatting rules
├──context-window.md         # copy & paste PROJECT-OVERVIEW and architecture for AI to understand codebase
├──jsconfig.json             # JS project config for ts_ls LSP
├──manifest.json             # Firefox extension manifest: permissions, content scripts, metadata
├──package-lock.json         # locked dependency versions
├──package.json              # npm scripts, dependencies, project metadata
├──roadmap.md                # priority-based issues and future feature ideas.
└──vite.config.js            # Vite build config for bundling the content script

4 directories, 22 files
```








The **core architecture can be reused** for 
chatgpt's temporary chats

* observe live DOM for completed turns
* extract a stable turn container
* save to IndexedDB
* inject sidebar/history UI
* reconstruct archived turns in a read-only view
* keep live/archive as separate render modes

That part should transfer well.

What will likely change a lot:

* selectors
* completion signal
* URL/session identity logic
* sidebar insertion point
* turn container structure
* action/button cleanup rules
* CSS needed for “native” replay

Biggest risk is not the DB or renderer idea.
It is whether ChatGPT’s DOM is more volatile or React-driven in a way that makes replay harder.

So:

* **DB layer:** reusable
* **event-driven URL/state idea:** reusable
* **liveView/archiveView split:** reusable
* **observer/scrape logic:** must be rewritten
* **sidebar injection:** must be rewritten
* **CSS replay:** must be rewritten

In other words: same system design, new site adapter.
