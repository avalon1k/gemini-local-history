/* src/content/modules/search.js */
import * as Find from "content/dom/finder.js";
import * as Events from "content/core/customEvents.js";
import * as Utils from "content/core/utils.js";
import * as Selectors from "content/core/selectors.js";
import * as Templates from "content/core/templates.js";
import * as Db from "content/db.js";
import { State } from "content/core/state.js";
import { setSidebarItemAsSelectedByUrl } from "content/modules/sidebar.js";
import { isSearchUrl, navigateToChat } from "content/core/router.js";

/**
 * @typedef {import("content/db.js").Chat} Chat
 * @typedef {import("content/db.js").Turn} Turn
 */

/**
 * @typedef {Chat & { turns: Turn[] }} ChatWithTurns
 */

/** @type {number} */
const MAX_CHARS_IN_SEARCH_RESULT_BODY = 200;

/** @type {ChatWithTurns[]} */
let cachedChats = [];

// Setup file-scoped BroadcastChannel to sync cache updates in background
const bc = new BroadcastChannel(Events.Type.BROADCAST);
bc.onmessage = async (event) => {
    const onSearch = isSearchUrl(State.currentViewUrl);
    if (!onSearch) return;

    const message = event.data;
    if (message && message.mode === Events.Mode.BROADCAST_SYNC_HISTORY) {
        console.log(
            "Gemini Local History: Sync history event. Re-hydrating cache.",
        );
        await refreshCachedChats();
    }
};

/**
 * Initializes the search module listeners.
 * Uses a State.searchInitialized guard to prevent duplicate listeners.
 * @returns {void}
 */
export function initSearch() {
    if (State.searchInitialized) return;
    State.searchInitialized = true;

    Events.listen(Events.Type.APP_SEARCH_ROUTE, async () => {
        console.log("Gemini Local History: APP_SEARCH_ROUTE triggered.");

        // 1. Hydrate memory cache once on search page entry
        await refreshCachedChats();

        const { promise } = await Utils.waitForElement(
            Find.searchWindowContainer,
        );
        const nativeSearch = await promise;
        if (!nativeSearch) {
            console.warn("Gemini Local History: searchContainer not found");
            return;
        }
        createSearchWrapper(nativeSearch);
    });

    console.log("Gemini Local History: initSearch() initialized");
}

/**
 * Clones and hides the native search container, injecting our custom `#glh-search-window-container`.
 * Sets up references and attaches key listeners.
 * @param {HTMLElement} nativeSearch - The native search container.
 * @returns {void}
 */
function createSearchWrapper(nativeSearch) {
    console.log("Gemini Local History: Setting up local search DOM.");

    // Clone and tag
    const search = /** @type {HTMLElement} */ (nativeSearch.cloneNode(true));
    search.classList.add("glh-element"); // used for cleanup in main.js (activity OFF -> ON)

    // Hide native search
    nativeSearch.style.display = "none";

    // Remove this nag (we will add it back if no recent chats)
    const noRecent = search.querySelector(
        Selectors.Gemini.SEARCH_NO_RECENT_CONVERSATIONS,
    );
    if (noRecent) noRecent.remove();

    // Insert the clone
    nativeSearch.insertAdjacentElement("afterend", search);
    nativeSearch.remove();

    // Get input element
    const searchInput = search.querySelector(Selectors.Gemini.SEARCH_INPUT);
    if (!(searchInput instanceof HTMLInputElement)) {
        console.warn("Gemini Local History: searchInput not found");
        return;
    }
    searchInput.focus();
    searchInput.parentElement.style.setProperty(
        "pointer-events",
        "auto",
        "important",
    ); // google does "none !important;"

    // Create and Insert clearBtn (google adds/removes it only when typing)
    const clearBtn = Utils.createElementFromTemplate(
        Templates.Search.RESULT_CLEAR_BUTTON,
    );
    if (!(clearBtn instanceof HTMLElement)) return;

    clearBtn.classList.add("glh-clear-btn-hidden"); // hide

    const searchInputContainer = search.querySelector(
        Selectors.Gemini.SEARCH_CONTAINER,
    );
    if (!(searchInputContainer instanceof HTMLElement)) {
        console.warn("Gemini Local History: searchContainer not found");
        return;
    }
    searchInputContainer.style.userSelect = "auto";
    searchInputContainer.appendChild(clearBtn);

    // Create "Recent" Heading and recentContainer
    const resultsContainer = search.querySelector(
        Selectors.Gemini.SEARCH_ZERO_STATE,
    );
    if (!(resultsContainer instanceof HTMLElement)) {
        console.warn("Gemini Local History: resultsContainer not found");
        return;
    }
    const recentHeading = Utils.createElementFromTemplate(
        Templates.Search.RECENT_CONVERSATIONS_HEADING,
    );
    const recentContainer = Utils.createElementFromTemplate(
        Templates.Search.RECENT_CONVERSATIONS_CONTAINER,
    );

    // resultsContainer is empty at this point (after noRecentConvs.remove())
    resultsContainer.appendChild(recentHeading);
    resultsContainer.appendChild(recentContainer);

    // Render initial empty query state (the 13 recent chats)
    renderSearchResults(search, "");

    // Setup Element Listeners
    searchInput.addEventListener("input", (e) =>
        handleSearchInput(e, clearBtn, search),
    );
    clearBtn.addEventListener("click", () =>
        handleClearInput(clearBtn, searchInput, search),
    );

    console.log("Gemini Local History: Target elements found in search DOM", {
        search,
        searchInput,
        searchInputContainer,
        resultsContainer,
    });
}

/**
 * Handles input events in the search text field.
 * @param {Event} event - The input event.
 * @param {HTMLElement} clearBtn - The clear input button element.
 * @param {HTMLElement} search - Our custom search container wrapper.
 * @returns {void}
 */
function handleSearchInput(event, clearBtn, search) {
    const searchInput = /** @type {HTMLInputElement} */ (event.target);
    const query = searchInput.value;

    const clearBtnHidden = clearBtn.classList.contains("glh-clear-btn-hidden");
    if (query && clearBtnHidden) {
        clearBtn.classList.remove("glh-clear-btn-hidden");
    } else if (!query && !clearBtnHidden) {
        clearBtn.classList.add("glh-clear-btn-hidden");
    }

    renderSearchResults(search, query.toLowerCase().trim()); // NOTE: we may not want to trim this
}

/**
 * Handles click events on the clear button.
 * @param {HTMLElement} clearBtn - The clear input button element.
 * @param {HTMLInputElement} searchInput - The search input text field.
 * @param {HTMLElement} search - Our custom search container wrapper.
 * @returns {void}
 */
function handleClearInput(clearBtn, searchInput, search) {
    searchInput.value = "";
    clearBtn.classList.add("glh-clear-btn-hidden");
    renderSearchResults(search, "");
}

/**
 * Filters the cached chats and renders the search results.
 * @param {HTMLElement} search - Our custom search container wrapper.
 * @param {string} query - The lowercase, trimmed, search query.
 * @returns {void}
 */
function renderSearchResults(search, query) {
    const resultsContainer = search.querySelector(
        Selectors.Gemini.SEARCH_ZERO_STATE,
    );
    if (!resultsContainer) {
        console.warn("Gemini Local History: resultsContainer not found");
        return;
    }

    // State 1: Empty Query AND No recent chats -> Render "No recent threads." message
    if (!query && cachedChats.length === 0) {
        const noRecent = Utils.createElementFromTemplate(
            Templates.Search.NO_RECENT_CONVERSATIONS,
        );
        resultsContainer.replaceChildren(noRecent);
        return;
    }

    // State 2: Empty Query -> Render exactly 13 Recent Chat titles
    if (!query) {
        const recentChats = cachedChats.slice(0, 13);
        const fragment = createRecentChatsFragment(recentChats);
        resultsContainer.replaceChildren(fragment);
        return;
    }

    // State 3: Active Search Query -> loop cached chats and get at most 20 results
    const results = matchChats(cachedChats, query);

    if (results.length === 0) {
        const noResults = Utils.createElementFromTemplate(
            Templates.Search.NO_RESULTS,
        );
        resultsContainer.replaceChildren(noResults);
        return;
    }

    const fragment = createSearchResultsFragment(results, query);
    resultsContainer.replaceChildren(fragment);
}

/**
 * Creates a DocumentFragment containing the "Recent" heading and list of recent chats.
 * @param {ChatWithTurns[]} chats - Array of recent chats to display.
 * @returns {DocumentFragment} The created fragment.
 */
function createRecentChatsFragment(chats) {
    const fragment = document.createDocumentFragment();

    const heading = Utils.createElementFromTemplate(
        Templates.Search.RECENT_CONVERSATIONS_HEADING,
    );
    const list = Utils.createElementFromTemplate(
        Templates.Search.RECENT_CONVERSATIONS_CONTAINER,
    );
    const gutter = Utils.createElementFromTemplate(
        Templates.Search.RECENT_BOTTOM_GUTTER,
    );

    chats.forEach((chat) => {
        const item = createRecentChatItem(chat);
        list.appendChild(item);
    });

    fragment.appendChild(heading);
    fragment.appendChild(list);
    fragment.appendChild(gutter);

    return fragment;
}

/**
 * Creates an individual recent chat item element and binds standard action listeners.
 * @param {ChatWithTurns} chat - The recent chat data.
 * @returns {HTMLElement} The created item element.
 */
function createRecentChatItem(chat) {
    const item = Utils.createElementFromTemplate(Templates.Search.RECENT_ITEM);

    const titleEl = item.querySelector(".title");
    const dateEl = item.querySelector(".date");

    titleEl.textContent = chat.title;
    dateEl.textContent = Utils.formatDate(chat.timestamp);

    // <----Recent item event listeners----------------------------------------->
    item.addEventListener("click", async () => {
        await navigateToChat(chat.url);
        if (State.sidebarOpen) {
            setSidebarItemAsSelectedByUrl(chat.url);
        }
    });

    // TODO: make arrow keys focus items
    // Keyboard Enter navigation
    item.addEventListener("keydown", async (/** @type {KeyboardEvent} */ e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            await navigateToChat(chat.url);
            if (State.sidebarOpen) {
                setSidebarItemAsSelectedByUrl(chat.url);
            }
        }
    });
    // <------------------------------------------------------------------------>

    return item;
}

/**
 * Creates a DocumentFragment containing the search results header and scrollable list.
 * @param {Array<{chatWithTurns: ChatWithTurns, titleMatch: boolean, matchedTurn: Turn|null, isPromptMatch: boolean}>} results - Filtered search results.
 * @param {string} query - The search query string.
 * @returns {DocumentFragment} The created fragment.
 */
function createSearchResultsFragment(results, query) {
    const fragment = document.createDocumentFragment();

    const header = Utils.createElementFromTemplate(
        Templates.Search.RESULT_HEADER,
    );
    const listFragment = Utils.createFragmentFromTemplate(
        Templates.Search.RESULT_CONTAINER,
    );

    const countText =
        results.length === 1 ? "1 result" : `${results.length} results`;
    header.textContent = `${countText} for “${query}”`;

    const ul = listFragment.querySelector(".search-results-list");
    results.forEach((result) => {
        const item = createSearchResultItem(result, query);
        ul.appendChild(item);
    });

    fragment.appendChild(header);
    fragment.appendChild(listFragment);

    return fragment;
}

/**
 * Creates a single search result list item with highlighted matches and surrounding snippet.
 * @param {{chatWithTurns: ChatWithTurns, titleMatch: boolean, matchedTurn: Turn|null, isPromptMatch: boolean}} result - The search result record.
 * @param {string} query - The search query string.
 * @returns {HTMLElement} The created search result item.
 */
function createSearchResultItem(result, query) {
    const item = Utils.createElementFromTemplate(Templates.Search.RESULT_ITEM);

    const titleEl = item.querySelector(".title");
    const textEl = item.querySelector(".text");
    const dateEl = item.querySelector(".date");

    const { chatWithTurns, titleMatch, matchedTurn, isPromptMatch } = result;

    // TODO: `"`, `""`, `'`, `''` all types of quotes are not being highlighted
    // (happens on titles and turns)
    //
    // TODO: also not highlighting matched words inside of a codeblock

    // 1. Highlight or set title
    if (titleMatch) {
        titleEl.innerHTML = Utils.safeHighlight(
            chatWithTurns.title,
            query,
            "glh-search-highlight",
        );
    } else {
        titleEl.textContent = chatWithTurns.title;
    }

    // 2. Format matching body snippet
    if (matchedTurn) {
        const prefix = isPromptMatch ? "User: " : "Gemini: ";
        const padding = (MAX_CHARS_IN_SEARCH_RESULT_BODY - prefix.length) / 2;
        const snippet = Utils.extractSurroundingSnippet(
            isPromptMatch ? matchedTurn.promptText : matchedTurn.responseText,
            query,
            padding,
        );
        const highlightedMatch = Utils.safeHighlight(
            snippet,
            query,
            "glh-search-highlight",
        );
        textEl.innerHTML = `${prefix}${highlightedMatch}`;
    } else {
        // Title-only match fallback: show first turn's prompt with "User: " prefix
        const firstTurn = chatWithTurns.turns[0];
        const prefix = "User: ";
        const padding = MAX_CHARS_IN_SEARCH_RESULT_BODY - prefix.length;
        const truncated = firstTurn
            ? firstTurn.promptText.slice(0, padding)
            : "";
        textEl.innerHTML = `${prefix}${Utils.escapeHtml(truncated)}`;
    }

    // 3. Format Date
    dateEl.textContent = Utils.formatDate(chatWithTurns.timestamp);

    // <----Result item event listeners----------------------------------------->
    item.addEventListener("click", async () => {
        await navigateToChat(chatWithTurns.url);
        if (State.sidebarOpen) {
            setSidebarItemAsSelectedByUrl(chatWithTurns.url);
        }
    });

    // TODO: make arrow keys focus items
    item.addEventListener("keydown", async (/** @type {KeyboardEvent} */ e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            await navigateToChat(chatWithTurns.url);
            if (State.sidebarOpen) {
                setSidebarItemAsSelectedByUrl(chatWithTurns.url);
            }
        }
    });
    // <------------------------------------------------------------------------>

    return item;
}

/**
 * Filters the cached chats based on a search query.
 * @param {ChatWithTurns[]} cachedChats - The loaded memory cache.
 * @param {string} query - The lowercase, trimmed search query.
 * @returns {Array<{chatWithTurns: ChatWithTurns, titleMatch: boolean, matchedTurn: Turn|null, isPromptMatch: boolean}>}
 */
export function matchChats(cachedChats, query) {
    const results = [];
    for (const chatWithTurns of cachedChats) {
        if (results.length >= 20) break;

        // Find the first matching title, starting chronologically
        const titleMatch = chatWithTurns.title.toLowerCase().includes(query);
        let matchedTurn = null;
        let isPromptMatch = false;

        if (!titleMatch) {
            // Find the first matching turn, starting chronologically
            for (const turn of chatWithTurns.turns) {
                if (turn.promptText.toLowerCase().includes(query)) {
                    matchedTurn = turn;
                    isPromptMatch = true;
                    break;
                }
                if (turn.responseText.toLowerCase().includes(query)) {
                    matchedTurn = turn;
                    isPromptMatch = false;
                    break;
                }
            }
        }

        if (titleMatch || matchedTurn) {
            results.push({
                chatWithTurns,
                titleMatch,
                matchedTurn,
                isPromptMatch,
            });
        }
    }
    return results;
}

/**
 * Refresh cachedChats with latest data from the DB.
 * @returns {Promise<void>}
 */
async function refreshCachedChats() {
    try {
        const chats = await Db.getAllChats(State.email);
        const turns = await Db.getAllTurns();

        // Normalize prompt/response text inside each turn with a simple fallback
        cachedChats = chats.map((chat) => {
            const chatTurns = turns.filter((t) => t.url === chat.url);

            // Sort turns chronologically to preserve turn sequence
            chatTurns.sort(
                /**
                 * @param {Turn} a
                 * @param {Turn} b
                 */
                (a, b) => a.timestamp - b.timestamp,
            );

            return {
                ...chat,
                turns: chatTurns, // TODO: this can probably just be promptText and responseText
            };
        });

        console.log(
            `Gemini Local History: Refreshed chat cache with: ${cachedChats.length} chats.`,
        );
    } catch (e) {
        console.error(
            "Gemini Local History: Failed to refresh cached chats",
            e,
        );
    }
}
