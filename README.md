# Gemini Local History

With Gemini's History off privacy feature, every chat is temporary. One accidental refresh, network loss, or navigation and the conversation is permanently gone.

Gemini Local History is a Firefox extension that saves and seamlessly displays your archive chats directly in the Gemini UI. Browse saved chats in the sidebar, find them through Gemini’s search page, and reopen them in the chat view with their formatting intact.

![Gemini warns that starting a new chat with History off will delete the current conversation](media/gemini-history-off-warning.png)

## Features

- Automatically archives prompts and responses from regular Gemini and Notebook chats while History is off.
- Adds local history to the Gemini sidebar and shows archived conversations in a read-only view that preserves their formatting.
- Searches saved titles, prompts, and responses from Gemini’s search page.
- Lets you pin, rename, or delete archived chats. The toolbar popup shows chat and turn counts, controls capture, and can clear the entire archive.

## Try it locally

The extension is currently unreleased. Install Firefox and Node.js 24 or newer, then run the following commands from the repository root.

```sh
npm install
npm run build
```

1. Open `about:debugging#/runtime/this-firefox` in Firefox.
2. Choose **Load Temporary Add-on** and select `dist/manifest.json` from this repository.
3. Open Gemini, sign in, and turn off **History** in Gemini’s settings. If Gemini was already open, reload the tab.
4. Start a chat. After a turn is saved, look for it in **Local History** in the Gemini sidebar.

## Storage and privacy

The extension reads the conversation displayed in your Gemini tab and saves it to IndexedDB in your Firefox profile. It has no server of its own and uploads no archive data. Clearing Gemini site data in Firefox will delete your saved chats. Gemini’s own handling of conversations is governed by your Google settings and policies.

## Development

Run `npm run verify` to type-check the JavaScript, lint it, and build the Firefox extension. The build output is in `dist/`.

- [`src/content/`](src/content/) handles Gemini’s page lifecycle, capture, archive rendering, and search.
- [`src/content/db.js`](src/content/db.js) stores chat metadata, turns, and deduplicated styles using Dexie and IndexedDB.
- [`src/background/`](src/background/) relays Gemini’s in-page navigation changes to the content script.
- [`src/popup/`](src/popup/) contains the toolbar popup, capture toggle, archive counts, and purge action.
- [`src/styles/`](src/styles/) contains extension styles and the styles used to integrate with Gemini’s interface.

## Affiliation

Gemini Local History is an independent project and is not affiliated with, endorsed by, or sponsored by Google.

## License

The project’s original code is available under the [MIT License](LICENSE). Third-party materials are subject to their own terms.
