## Project: Gemini Local History

A Firefox extension that stores **Gemini chats locally** for use with **Gemini Activity: OFF**.

Main purpose:

* Gemini Activity OFF only keeps chats temporarily
* this extension creates a **local, read-only history layer**
* chats are stored in IndexedDB and displayed in the Gemini sidebar
* archived chats can be reopened in a native-looking read-only view

---

## Current repo structure

```bash
➜  gemini-local-history git:(master) ✗ dev-tree
/gemini-local-history
│
├──/dist
│  └──content.js            # bundled content script (vite output)
├──/src
│  ├──/content
│  │  ├──main.js            # bootstrap: init DB, renderer, sidebar, observer
│  │  ├──observer.js        # watches DOM, captures turns, saves to DB
│  │  ├──renderer.js        # handles live/archive view switching
│  │  └──sidebar.js         # injects sidebar UI + handles click/navigation
│  ├──context-window        # (unused/experimental) context capture ideas
│  ├──db.js                 # Dexie schema + all DB read/write logic
│  ├──/styles
│  │  └──inject.css         # all injected UI + layout styles
│  ├──t.css                 # scratch CSS dumps for debugging
│  └──t.html                # scratch DOM dumps for debugging
│
├──.gitignore               # ignore build artifacts, node_modules, etc
├──.prettierrc              # formatting rules
├──README.md                # project overview (to be expanded)
├──manifest.json            # extension config (permissions, scripts)
├──package-lock.json        # dependency lockfile
├──package.json             # scripts + dependencies
└──vite.config.js           # build config for bundling content script

 4 directories, 17 files
➜  gemini-local-history git:(master) ✗
```

---

## What each main file does

### `src/content/main.js`

Bootstraps the extension.

Current order:

* `initDB()`
* `initRenderer()`
* `initSidebar()`
* `initObserver()`

---

### `src/db.js`

Dexie / IndexedDB layer.

Current schema:

* `chats: "url, timestamp"`
* `entries: "++id, chatUrl, timestamp"`

Responsibilities:

* open DB
* save chat metadata
* save individual turns
* fetch recent chats for sidebar
* fetch full turn list for archive rendering
* delete full chat later

Important current behavior:

* `saveChatTurn(url, title, data)` preserves the original title per URL
* entries now store full cleaned turn HTML as:

  * `outerHtml`

---

### `src/content/observer.js`

Watches live Gemini DOM and saves completed turns.

Current logic:

* observes `#liveView` only
* waits for `thumb-up-button` to appear
* resolves enclosing `.conversation-container`
* uses a `WeakSet` to avoid processing the same live turn twice
* clones the turn container
* preserves layout structure
* hides action controls using visibility instead of deleting them or display: none; on them
* saves cleaned `outerHtml` to DB
* dispatches same-tab URL event
* broadcasts cross-tab sync

Important event:

```js
window.dispatchEvent(
  new CustomEvent("gemini-history-real-url-updated", {
    detail: { url: window.location.href },
  }),
);
```

Current same-tab URL source of truth:

* observer
* not sidebar

---

### `src/content/renderer.js`

Handles live/archive view switching.

Current architecture:

* creates `#liveView`
* creates sibling `#archiveView`
* `#liveView` wraps the live Gemini area
* `#archiveView` is the injected read-only archive surface

Switch logic:

* archive mode:

  * render saved turns into `#archiveView`
  * hide `#liveView`
  * show `#archiveView`
  * hide input container with `visibility: hidden`
* live mode:

  * hide `#archiveView`
  * show `#liveView`
  * clear archive DOM
  * restore input container visibility

Important CSS dependency:

* `#liveView { display: contents; }`

That prevents layout breakage from introducing a wrapper element into Gemini’s live DOM.

---

### `src/content/sidebar.js`

Handles local-history sidebar injection and archive switching.

Responsibilities:

* find the correct sidebar `infinite-scroller`
* observe open/close via `.disable-scroll`
* render “Local History” header and local chat items
* support both Activity ON and Activity OFF sidebar DOM
* keep active record highlighted
* listen for same-tab URL updates from observer
* listen for BroadcastChannel sync from other tabs
* switch between archive/live on click

Important current logic:

* sidebar no longer owns live URL truth
* sidebar keeps local state like:

  * `realUrl`
  * `isArchiveShowing`

Important same-tab listener:

```js
window.addEventListener("gemini-history-real-url-updated", (e) => {
    realUrl = e.detail.url;

    if (isSidebarOpen(scroller)) {
        renderLocalHistory(scroller);
    }
});
```

Important sidebar scroller fix:

* there are two `infinite-scroller`s on the page
* the main chat one has `data-test-id="chat-history-container"`
* sidebar now finds the other one by exclusion using `querySelectorAll(...).find()`

---

### `src/styles/inject.css`

Injected UI styles.

Current responsibilities:

* local-history sidebar styling
* native-ish sidebar spacing / hover / active state (HARDCODED)
* `#liveView` / `#archiveView` layout
* archive surface layout approximation
* input lock / visibility helpers

Current important rules:

* `#liveView { display: contents; }`
* `#archiveView` mimics main chat scroll region enough to render archived turns

---

## Architectural overview

## Core idea

The extension maintains a **local archive of Gemini turns** and overlays that archive into Gemini’s own UI.

There are 3 main subsystems:

1. **Observer** → captures completed live turns
2. **DB** → stores metadata + turn snapshots
3. **Sidebar/Renderer** → lets user switch between live and archived chats

---

## Live data capture flow

### Trigger

A turn is considered complete when a `thumb-up-button` appears inside the live Gemini response.

### Observer flow

1. MutationObserver sees added nodes under `#liveView`
2. looks for `thumb-up-button`
3. resolves enclosing `.conversation-container`
4. skips if already processed in `WeakSet`
5. clones that turn container
6. hides action controls in the clone
7. extracts prompt text + response text
8. saves turn to DB
9. dispatches URL update event
10. broadcasts sidebar sync to other tabs

### Why `#liveView` scope matters

Originally observer watched too broadly and also saw archive DOM.
That caused duplicate DB entries.
Scoping to `#liveView` fixed the major duplication bug.

---

## DB model

### `chats`

Stores one DB row per archived chat:

* `url`
* `title`
* `timestamp`

Used for:

* sidebar list
* recent ordering

### `entries`

Stores one DB row per turn:

* auto-increment id
* `chatUrl`
* `timestamp`
* `prompt`
* `response`
* `outerHtml`
* `plaintext`

Used for:

* rebuilding an archived chat in `#archiveView`

---

## Sidebar architecture

Sidebar injects a local section below Gemini’s own sidebar content.

### Activity ON

Gemini already has:

* `.chat-history-list`
* `<conversations-list>`

Extension appends local fragment into existing `conversations-list`.

### Activity OFF

Gemini only has:

* a nag box:

  * `[data-test-id="bard-activity-disabled-message"]`

Extension creates:

* `CHAT_HISTORY_LIST`
* `CONVERSATION_LIST`

Then inserts them, removes the nag box, and appends local history content.

### Local section structure

* Header:

  * `Local History`
* Conversation container
* Item list with `data-local-url`

### Active item logic

If record URL matches `realUrl`, item gets green active border.

---

## Renderer architecture

Current structure is conceptually:

```html
<div id="liveView">
  <div id="chat-history">...</div>
  <div class="autosuggest-scrim"></div>
</div>

<div id="archiveView"></div>
```

### Why this architecture was chosen

Earlier attempts wrapped per-turn containers and broke Gemini rendering.

Current model:

* leave live Gemini DOM intact
* swap whole live/archive surfaces
* archive is a separate reconstructed view

### Archive render flow

1. user clicks a sidebar local-history item
2. sidebar dispatches:

```js
new CustomEvent("gemini-history-swap", {
  detail: { mode: "ARCHIVE", url: clickedUrl }
})
```

3. renderer fetches `entries` for that URL
4. renderer dumps saved `outerHtml` into `#archiveView`
5. hides `#liveView`
6. shows `#archiveView`
7. hides `input-container`

### Return to live

1. sidebar dispatches live swap event
2. renderer hides archive
3. shows live
4. clears archive DOM
5. restores input visibility

---

## Current URL model

The sidebar no longer tries to infer live URL from page load.

### Source of truth

Observer owns the real live chat URL because only observer knows when a real live turn completed.

Observer dispatches:

```js
gemini-history-real-url-updated
```

Sidebar listens and updates:

* `realUrl`

Sidebar uses `realUrl` for:

* active green border
* deciding if clicked item is current live chat

### Browser URL switching

Sidebar currently uses full-path history updates:

* `history.replaceState(...)`

This replaced earlier broken hash logic that produced:

* `/app#`

Browser history edge cases are still not fully tested.

---

## Key implementation patterns

## 1. Same-tab sync

Uses DOM event:

```js
gemini-history-real-url-updated
```

## 2. Cross-tab sync

Uses:

```js
BroadcastChannel("gemini_local_history")
```

## 3. Render cleanup

`renderLocalHistory(scroller)` clears previous injected sidebar nodes before rerendering.

## 4. Scoped cleanup

`clearLocalNodes(scroller)` is scoped to the sidebar scroller, not `document`.

---

## Current important code patterns

## Observer processing

Conceptually:

```js
const clonedTurn = turnContainer.cloneNode(true);

// hide, do not remove
clonedTurn.querySelectorAll("user-query .action-button-container").forEach((el) => {
  el.style.visibility = "hidden";
  el.style.pointerEvents = "none";
});

clonedTurn.querySelectorAll("message-actions").forEach((el) => {
  el.style.visibility = "hidden";
  el.style.pointerEvents = "none";
});

clonedTurn.querySelectorAll(".response-container-header").forEach((el) => {
  el.style.visibility = "hidden";
  el.style.pointerEvents = "none";
});
```

This preserves layout better than deletion.

---

## Renderer archive swap

Conceptually:

```js
archiveView.innerHTML = entries.map((e) => e.outerHtml).join("");

liveView.style.display = "none";
archiveView.style.display = "block";

const inputParent = inputArea.closest("input-container");
if (inputParent) inputParent.style.visibility = "hidden";
```

And on restore:

```js
archiveView.style.display = "none";
liveView.style.display = "contents";
archiveView.innerHTML = "";

const inputParent = inputArea.closest("input-container");
if (inputParent) inputParent.style.visibility = "";
```

---

## Sidebar initialization

Conceptually:

* poll until correct sidebar scroller exists
* pick `infinite-scroller` that is **not** the main chat scroller
* bind sidebar open/close observer
* bind same-tab URL listener
* bind BroadcastChannel
* bind click handler

---

## What is working now

### Core MVP works

* save turns locally
* show local records in sidebar
* activity ON sidebar injection works
* activity OFF sidebar injection works when there are records
* active live chat gets green border
* cross-tab sync works
* same-tab active-state sync works
* archive rendering works
* live/archive switching works
* input area is hidden in archive
* action buttons are hidden in archive
* DB storage is functioning
* duplicate explosion bug was mostly fixed by observer scoping

---

## Known remaining issues

### UI / rendering

* slight right padding mismatch in archive view
* avatar gutter SVG is not rendering in archive view
* archive DOM still needs more fidelity testing with:

  * long chats
  * code blocks
  * math
  * formatted outputs

### Sidebar

* sidebar CSS still has some hardcoded layout values
* needs more polish for mobile / smaller layouts
* needs more testing with Activity ON to ensure local section always appears correctly below native `Chats`

### URL / state

* browser back/forward behavior needs more testing
* refresh behavior needs more testing
* `New Chat` flow needs more testing
* stale state edge cases still need testing

### Data correctness

* account/user scoping still needs to be added
* otherwise multiple Gemini accounts can share one local history DB namespace

---

## Current roadmap

## High-priority bug / polish work

* fix archive right padding issue
* fix avatar rendering
* reduce sidebar CSS hardcoding or add mobile-safe variants
* test browser back/forward and URL edge cases
* test refresh and `New Chat`
* test Activity ON extensively
* test long/formatted chats in archive

## High-priority feature work

* delete archived chats
* likely multi-select / checkbox UI in sidebar

## Future features

* sidebar search bar

  * filter by title and plaintext
* right-side jump timeline for turns
* folder organization
* bulk delete via drag/selection
* custom copy buttons in archive

---

## Recommended immediate next focus

Since the system is now a valid MVP:

* start a new chat focused on **bug fixing and polish**
* likely first targets:

  * account scoping
  * URL / refresh edge-case testing
  * archive UI polish
  * delete flow

---

## Short project summary

This project is now a working local-history layer for Gemini Activity OFF.

It:

* captures completed Gemini turns
* stores them in Dexie
* injects them into Gemini’s sidebar
* reconstructs archived chats in a read-only archive view
* synchronizes state across tabs
* keeps a near-native UI

The hardest architectural work is already done.



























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
