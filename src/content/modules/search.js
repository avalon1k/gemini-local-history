/* src/content/modules/search.js */
import * as Find from "content/dom/finder.js";
import * as RelativeFinder from "content/dom/relativeFinder.js";
import * as Events from "content/core/events.js";
import * as Utils from "content/core/utils.js";
import * as Selectors from "content/core/selectors.js";
import * as Templates from "content/core/templates.js";
import * as Db from "content/db.js";
import * as Router from "content/core/router.js";
import * as Sidebar from "content/modules/sidebar.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

// TODO: Fix mobile.
// Issues:
// - showing two 'X' icons (we need to snip gemini's native one)
// To fix, we need to document.querySelector('[data-test-id="close-button"]')?.remove() only on mobile VPs
//
// - The 'X' icon should not clear input on mobile.
// Instead, it should call APP_VIEW_SWITCH with RESET_TO_LIVE.
// 
// - The MAX_CHARS_RESULT_BODY is wrong on smaller VPs (including mobile)
// Fix: we need to calculate the amount of chars to show dynamically.
// Maybe I can do `const chars = (resultItem.getBoundingClientRect().width / RESULT_ITEM_WIDTH_AT_112_CHARS) * 112`
// 

/**
 * @typedef {Object} Turn
 * @property {string} promptText   – The user’s prompt.
 * @property {string} responseText – The model’s response.
 */

/**
 * @typedef {Object} ChatWithTurns
 * @property {string}  title        – Title or name of the entry.
 * @property {number}  timestamp    – Unix‑epoch time (ms) when the entry was created/updated.
 * @property {string}  url          – Associated URL.
 * @property {boolean} pinned       – Whether the entry is pinned.
 * @property {boolean} isNotebook   – Flag indicating a notebook chat.
 * @property {Turn[]}  turns        – Ordered list of prompt/response pairs.
 */

/**
 * @typedef {Object} MatchedChatResult
 * @property {ChatWithTurns} chatWithTurns   – original chat object
 * @property {boolean}      titleMatch      – true when the title contains the query
 * @property {Turn|null}    matchedTurn     – first matching turn (null if the title matched)
 * @property {boolean}      isPromptMatch   – true if the match is in the prompt, false if in the response
 */

/** @type {string} */
const MOBILE_MEDIA_QUERY = "(max-width: 960px)";
/** @type {number} */
const REFERENCE_VP_WIDTH = 1280;       // My viewport size that I used when finding char limits
/** @type {number} */
const REFERENCE_CHAR_LIMIT = 112;      // Target character limit at reference width
/** @type {number} */
const PADDING_RATIO = 0.33;            // Golden ratio for centering snippet match

/** @type {Array<ChatWithTurns>} */
let cachedChats = [];

/**
 * Registers persistent listeners under GLOBAL for search route entry/exit.
 * @returns {void}
 */
export function setupListeners() {
    Events.listenGroup("GLOBAL", Events.Type.SEARCH_ROUTE_ENTERED, () => {
        initSearch();
    });
    Events.listenGroup("GLOBAL", Events.Type.SEARCH_ROUTE_EXIT, () => {
        cleanup();
    });
}

/**
 * Initializes the search route view, data cache, and transient listeners.
 * @returns {Promise<void>}
 */
export async function initSearch() {
    if (State.Search.active) return;
    State.Search.active = true;

    const signal = Events.getGroupSignal("SEARCH");

    // 1. Fetch DB cache on Route Entry
    await refreshCachedChats();
    if (signal.aborted) return;

    // 2. Poll for DOM Search Container
    const nativeSearch = await Utils.waitForElement(
        Find.searchWindowContainer,
        100,
        signal,
    );
    if (!nativeSearch) return;

    createSearchWrapper(nativeSearch);

    // 3. Sync cache when history changes in another tab
    // (Registered on "SEARCH" group so it automatically cleans up when leaving route)
    Events.onBroadcast("SEARCH", async (data) => {
        if (data?.mode === Events.Mode.BROADCAST_SYNC_HISTORY) {
            Logger.Search.LOG_SYNC();

            await refreshCachedChats();
        }
    });

    Logger.Search.LOG_INITIALIZED();
}

/**
 * Tears down search route listeners and resets related state.
 * @returns {void}
 */
export function cleanup() {
    Events.cleanupGroup("SEARCH");
    State.Search.active = false;
    cachedChats = []; // optional
}

/**
 * Creates the /search wrapper
 * - Clones native search container
 * - Hides native search container
 * - Injects the cloned as a replacement
 * - Displays initial "Recent" results
 * @param {HTMLElement} nativeSearch
 * @returns {void}
 */
function createSearchWrapper(nativeSearch) {
    Logger.Search.LOG_DOM_SETUP();

    // Clone and tag
    const search = /** @type {HTMLElement} */ (nativeSearch.cloneNode(true));
    search.classList.add("glh-element"); // used for cleanup in main.js (activity OFF -> ON)

    // Hide native search
    nativeSearch.style.display = "none";

    // Snip Gemini's native close button on mobile/tablet VPs
    const isMobile = window.matchMedia(MOBILE_MEDIA_QUERY).matches;
    if (isMobile) {
        const nativeCloseBtn = search.querySelector('[data-test-id="close-button"]');
        nativeCloseBtn?.remove();
    }

    // Insert the clone
    nativeSearch.insertAdjacentElement("afterend", search);
    nativeSearch.remove();

    // Get input element
    const searchInput = search.querySelector(Selectors.Gemini.SEARCH_INPUT);
    if (!(searchInput instanceof HTMLInputElement)) {
        Logger.Search.WARN_NO_INPUT();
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

    if (!isMobile) {
        clearBtn.classList.add("glh-clear-btn-hidden"); // hide initially on desktop
    }

    const searchInputContainer = search.querySelector(
        Selectors.Gemini.SEARCH_CONTAINER,
    );
    if (!(searchInputContainer instanceof HTMLElement)) {
        Logger.Search.WARN_NO_CONTAINER();
        return;
    }
    searchInputContainer.style.userSelect = "auto";
    searchInputContainer.appendChild(clearBtn);

    const resultsContainer = search.querySelector(
        Selectors.Gemini.SEARCH_ZERO_STATE,
    );
    if (!resultsContainer) {
        Logger.Search.WARN_NO_CONTAINER();
        return;
    }

    // Clear any gemini elements in the initial results container
    resultsContainer.replaceChildren();

    // Render initial empty query state (the 13 recent chats)
    renderSearchResults(search, "");

    // Setup Element Listeners
    searchInput.addEventListener("input", (e) =>
        handleSearchInput(e, clearBtn, search),
    );
    clearBtn.addEventListener("click", () =>
        handleClearInput(clearBtn, searchInput, search),
    );
    search.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            handleKeyboardNavigation(e, search, searchInput);
        }
    });
}

/**
 * Handles input events in the search text field.
 * @param {Event} event
 * @param {HTMLElement} clearBtn
 * @param {HTMLElement} search
 * @returns {void}
 */
function handleSearchInput(event, clearBtn, search) {
    const searchInput = /** @type {HTMLInputElement} */ (event.target);
    const query = searchInput.value;

    const isMobile = window.matchMedia(MOBILE_MEDIA_QUERY).matches;
    if (!isMobile) {
        const clearBtnHidden = clearBtn.classList.contains("glh-clear-btn-hidden");
        if (query && clearBtnHidden) {
            clearBtn.classList.remove("glh-clear-btn-hidden");
        } else if (!query && !clearBtnHidden) {
            clearBtn.classList.add("glh-clear-btn-hidden");
        }
    }

    renderSearchResults(search, query.toLowerCase().trim()); // NOTE: we may not want to trim this
}

/**
 * Handles click events on the clear button.
 * @param {HTMLElement} clearBtn
 * @param {HTMLInputElement} searchInput
 * @param {HTMLElement} search
 * @returns {void}
 */
function handleClearInput(clearBtn, searchInput, search) {
    const isMobile = window.matchMedia(MOBILE_MEDIA_QUERY).matches;
    if (isMobile) {
        // if live chat, navigate back to it, else navigate to "/app"
        Router.navigateToChat(State.Nav.liveViewUrl ? State.Nav.liveViewUrl : "/app")
    } else {
        searchInput.value = "";
        clearBtn.classList.add("glh-clear-btn-hidden");
        renderSearchResults(search, "");
    }
}

/**
 * Filters the cached chats and renders the search results.
 * @param {HTMLElement} search
 * @param {string} query
 * @returns {void}
 */
function renderSearchResults(search, query) {
    const resultsContainer = search.querySelector(
        Selectors.Gemini.SEARCH_ZERO_STATE,
    );
    if (!resultsContainer) {
        Logger.Search.WARN_NO_CONTAINER();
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
    const maxChars = getMaxChars();
    const fragment = createSearchResultsFragment(results, query, maxChars);
    resultsContainer.replaceChildren(fragment);
}

/**
 * Creates a DocumentFragment containing the "Recent" heading and list of recent chats.
 * @param {ChatWithTurns[]} chats
 * @returns {DocumentFragment}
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
 * Creates an individual recent chat item element and binds action listeners.
 * @param {ChatWithTurns} chatWithTurns
 * @returns {HTMLElement}
 */
function createRecentChatItem(chatWithTurns) {
    const item = Utils.createElementFromTemplate(Templates.Search.RECENT_ITEM);

    const titleEl = item.querySelector(".title");
    titleEl.textContent = chatWithTurns.title;
    item.querySelector(".date").textContent = Utils.formatDate(chatWithTurns.timestamp);

    if (chatWithTurns.isNotebook) {
        titleEl.prepend(createNotebookIcon());
    }

    // <----Recent item event listeners----------------------------------------->
    const onActivate = async () => await activateChat(chatWithTurns.url);

    item.addEventListener("click", onActivate);
    item.addEventListener("keydown", async (/** @type {KeyboardEvent} */ e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            await onActivate();
        }
    });
    // <------------------------------------------------------------------------>

    return item;
}

/**
 * Creates a DocumentFragment containing the search results header and scrollable list.
 * @param {Array<MatchedChatResult>} results - Filtered search results.
 * @param {string} query - The search query string.
 * @param {number} maxChars - The dynamic character limit based on viewport.
 * @returns {DocumentFragment} The created fragment.
 */
function createSearchResultsFragment(results, query, maxChars) {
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
        const item = createSearchResultItem(result, query, maxChars);
        ul.appendChild(item);
    });

    fragment.appendChild(header);
    fragment.appendChild(listFragment);

    return fragment;
}

/**
 * Creates a single search result list item with highlighted matches and surrounding snippet.
 * @param {MatchedChatResult} result
 * @param {string} query - The search query string.
 * @param {number} maxChars - The dynamic character limit based on viewport.
 * @returns {HTMLElement} The created search result item.
 */
function createSearchResultItem(result, query, maxChars) {
    const item = Utils.createElementFromTemplate(Templates.Search.RESULT_ITEM);

    const titleEl = item.querySelector(".title");
    const textEl = item.querySelector(".text");
    const dateEl = item.querySelector(".date");

    const { chatWithTurns, titleMatch, matchedTurn, isPromptMatch } = result;

    // TODO: `"`, `""`, `'`, `''` all types of quotes are not being highlighted
    // (happens on titles and turns)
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

    if (chatWithTurns.isNotebook) {
        titleEl.prepend(createNotebookIcon());
    }

    // 2. Format matching body snippet
    if (matchedTurn) {
        const padding = maxChars * PADDING_RATIO;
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
        textEl.innerHTML = `${highlightedMatch}`;
    } else {
        // Title-only match fallback: show first turn's prompt
        const firstTurn = chatWithTurns.turns[0];
        const truncated = firstTurn
            ? firstTurn.promptText.slice(0, maxChars)
            : "";
        textEl.innerHTML = `${Utils.escapeHtml(truncated)}`;
    }

    // 3. Format Date
    dateEl.textContent = Utils.formatDate(chatWithTurns.timestamp);

    // <----Result item event listeners----------------------------------------->
    const onActivate = async () => await activateChat(chatWithTurns.url);

    item.addEventListener("click", onActivate);
    item.addEventListener("keydown", async (/** @type {KeyboardEvent} */ e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            await onActivate();
        }
    });
    // <------------------------------------------------------------------------>

    return item;
}

/**
 * Filters the cached chats based on a search query.
 * @param {ChatWithTurns[]} cachedChats - The loaded memory cache.
 * @param {string} query - The lowercase, trimmed search query.
 * @returns {Array<MatchedChatResult>}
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
 * Refreshes cachedChats with latest data from the DB.
 * @returns {Promise<void>}
 */
async function refreshCachedChats() {
    try {
        const [chats, notebookChats, turns] = await Promise.all([
            Db.getAllChats(State.Session.email),
            Db.getAllNotebookChats(State.Session.email),
            Db.getAllTurns(),
        ]);

        const taggedChats = chats.map((c) => ({ ...c, isNotebook: false }));
        const taggedNotebooks = notebookChats.map((c) => ({ ...c, isNotebook: true }));

        const mergedChats = [...taggedChats, ...taggedNotebooks];
        mergedChats.sort(Db.pinnedAndTimestamps);

        cachedChats = mergedChats.map((chat) => {
            const chatTurns = turns
                .filter((t) => t.url === chat.url)
                .sort((a, b) => a.timestamp - b.timestamp) // Sort turns chronologically to preserve turn sequence
                .map((t) => ({
                    promptText: t.promptText,
                    responseText: t.responseText,
                }));

            return {
                title: chat.title,
                timestamp: chat.timestamp,
                url: chat.url,
                pinned: chat.pinned,
                isNotebook: chat.isNotebook,
                turns: chatTurns,
            };
        });

        Logger.Search.LOG_CACHE_REFRESHED(cachedChats.length);
    } catch (e) {
        Logger.Search.ERR_CACHE_FAILED(e);
    }
}

/**
 * Shared helper to navigate to a chat and select its sidebar item.
 * @param {string} url
 * @returns {Promise<void>}
 */
async function activateChat(url) {
    await Router.navigateToChat(url);
    const infiniteScroller = /** @type {HTMLElement} */ (
        document.querySelector(Selectors.Gemini.SIDEBAR_SCROLLER)
    );
    if (RelativeFinder.isSidebarOpen(infiniteScroller)) {
        Sidebar.setSidebarItemAsSelectedByUrl(url);
    }
}

/**
 * Creates and returns a notebook icon element
 * @returns {HTMLElement} The created icon element wrapper.
 */
function createNotebookIcon() {
    const template = `
        <gem-icon _ngcontent-ng-c2779179397="" class="gem-nav-list-item-icon ng-star-inserted" _nghost-ng-c912528062="" style="display: inline-flex !important; padding: 0px !important;">
            <mat-icon _ngcontent-ng-c912528062="" role="img" class="glh-notebook-icon-alignment-fix mat-icon notranslate lm-icon-m lumi-symbols mat-ligature-font mat-icon-no-color ng-star-inserted" aria-hidden="true" data-mat-icon-type="font" data-mat-icon-name="notebook" data-mat-icon-namespace="lumi-symbols" fonticon="notebook"></mat-icon>
        </gem-icon>
    `.trim();
    return Utils.createElementFromTemplate(template);
}

/**
 * Arrow‑key navigation for the search view.
 * Focuses the next/previous chat item or returns to the input.
 * @param {KeyboardEvent} e - The keyboard event.
 * @param {HTMLElement} search - The search wrapper container.
 * @param {HTMLInputElement} searchInput - The text search input.
 * @returns {void}
 */
function handleKeyboardNavigation(e, search, searchInput) {
    const items =
        Array.from(
        /** @type {NodeListOf<HTMLElement>} */(
                search.querySelectorAll(
                    ".snippet-container, .conversation-container"
                )
            )
        );
    if (items.length === 0) return;

    const active = /** @type {HTMLElement} */ (document.activeElement);
    const idx = items.indexOf(active);

    if (e.key === "ArrowDown") {
        e.preventDefault();
        // From the input → first item; otherwise → next item (if any)
        (active === searchInput ? items[0] : items[idx + 1])?.focus();
    } else if (e.key === "ArrowUp") {
        e.preventDefault();
        // From first item → back to input; otherwise → previous item
        (idx > 0 ? items[idx - 1] : searchInput).focus();
    }
}

/**
 * Calculates the maximum characters to display in a search snippet based on the current item width.
 * @returns {number} The dynamic character limit.
 */
function getMaxChars() {
    const vpWidth = document.body.getBoundingClientRect().width

    const calculated = Math.floor((vpWidth / REFERENCE_VP_WIDTH) * REFERENCE_CHAR_LIMIT);

    return calculated;
}
