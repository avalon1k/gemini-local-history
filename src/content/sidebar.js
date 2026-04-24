import { getRecentChatList } from "../db.js";

// start at #liveView URL
let previousClickedUrl = window.location.href;

const bc = new BroadcastChannel("gemini_local_history");

const HEADER_TEMPLATE = `
<div class="title-container local-history-node">
    <h1 class="title gds-label-l">Local History</h1>
</div>`;

const ITEM_TEMPLATE = `
<div class="conversation-items-container local-history-node side-nav-opened">
  <a class="conversation" role="button">
    <div class="conversation-title gds-label-l"></div>
    <div class="glh-trailing-spacer" aria-hidden="true"></div>
  </a>
</div>`;

const CHAT_HISTORY_LIST = `
<div class="chat-history-list"></div>`;

const CONVERSATION_LIST = `
<conversations-list data-test-id="all-conversations"
        class="sidenav-style-updates ia-redesign side-nav-style-updates">
</conversations-list>
`;

const CONVERSATION_CONTAINER = `
<div role="region" class="conversations-container" id="conversations-list-0"></div>`;

/**
 * @typedef {Object} ChatListRecord
 * @property {string} title
 * @property {string} url
 */

/**
 * Initializes the Sidebar Observer and state
 */
export function initSidebar() {
    const setupInterval = setInterval(() => {
        const scrollers = Array.from(
            document.querySelectorAll("infinite-scroller"),
        );

        const scroller = scrollers.find(
            (el) => !el.matches('[data-test-id="chat-history-container"]'),
        );

        if (!scroller) return;

        clearInterval(setupInterval);

        window.addEventListener("gemini-history-real-url-updated", () => {
            if (isSidebarOpen(scroller)) {
                renderLocalHistory(scroller);
            }
        });

        // Initial check: if sidebar is already open
        if (isSidebarOpen(scroller)) {
            renderLocalHistory(scroller);
        }

        // Watch for Sidebar Open/Close
        const observer = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                if (mutation.attributeName === "class") {
                    if (!isSidebarOpen(scroller)) {
                        clearLocalNodes();
                    } else {
                        renderLocalHistory(scroller);
                    }
                }
            }
        });

        observer.observe(scroller, { attributes: true });

        // Sync from other tabs
        bc.onmessage = (msg) => {
            if (msg.data.type === "SYNC_HISTORY" && isSidebarOpen(scroller)) {
                renderLocalHistory(scroller);
            }
        };

        scroller.addEventListener("click", handleSidebarClick);

        console.log("Gemini Local History: Sidebar initialized.");
    }, 100);
}

/**
 * Renders the Local History section
 * @param {Element} scroller
 */
async function renderLocalHistory(scroller) {
    clearLocalNodes();

    /** @type {ChatListRecord[]} */
    const records = await getRecentChatList(25);

    if (records.length === 0) return;

    const fragment = document.createDocumentFragment();

    // 1. Create Header
    const headerNode = createTemplateNode(HEADER_TEMPLATE);

    headerNode.classList.add("local-history-node");
    fragment.appendChild(headerNode);

    const convContainer = createTemplateNode(CONVERSATION_CONTAINER);
    convContainer.classList.add("local-history-node");

    // 2. Create Items
    records.forEach((record) => {
        const itemNode = createTemplateNode(ITEM_TEMPLATE);

        const itemTitleNode = itemNode.querySelector(
            ".conversation-title.gds-label-l",
        );

        if (itemTitleNode) itemTitleNode.textContent = record.title;

        itemNode.classList.add("local-history-node");
        itemTitleNode?.classList.add("local-history-title-node");
        itemNode.setAttribute("data-local-url", record.url);

        // Apply Electric Green if this item matches the live session truth
        if (record.url === window.location.href) {
            itemNode.classList.add("local-active-border");
        }

        convContainer.appendChild(itemNode);
    });

    fragment.appendChild(convContainer);

    // 3. Injection Logic
    let convList = scroller.querySelector("conversations-list");

    // Gemini Activity OFF reminder
    const nagBox = scroller.querySelector(
        '[data-test-id="bard-activity-disabled-message"]',
    );

    if (nagBox) {
        // Gemini Activity is OFF
        // We need to make the <conversations-list> and it's parent ourselves.
        const chatHistoryListNode = createTemplateNode(CHAT_HISTORY_LIST);
        convList = createTemplateNode(CONVERSATION_LIST);
        chatHistoryListNode.appendChild(convList);

        nagBox.insertAdjacentElement("beforebegin", chatHistoryListNode);
        nagBox.remove();
    }

    if (convList) {
        convList.classList.add("glh-conversations-host");
        // Scenario A: Activity ON
        convList.appendChild(fragment);
    }
}

/**
 * Wraps a template with a div.
 * Returns the template as an element.
 * @param {string} template
 * @returns {Element}
 */
function createTemplateNode(template) {
    const wrapper = document.createElement("div");
    wrapper.innerHTML = template;

    const node = wrapper.firstElementChild;
    if (!node) {
        throw new Error("createTemplateNode: template produced no element");
    }

    return node;
}

/**
 * Cleanup injected elements
 */
function clearLocalNodes() {
    document.querySelectorAll(".local-history-node").forEach((n) => n.remove());
}

/**
 * @param {Element} scroller
 * @returns {boolean}
 */
function isSidebarOpen(scroller) {
    return !scroller.classList.contains("disable-scroll");
}

/**
 * Click Handler with Logic Guards
 * @param {MouseEvent} e
 */
async function handleSidebarClick(e) {
    if (!(e.target instanceof Element)) return;

    const item = e.target.closest("[data-local-url]");
    if (!(item instanceof HTMLElement)) return;

    e.preventDefault();

    const clickedUrl = item.getAttribute("data-local-url");
    if (!clickedUrl) return;

    // Guard: Prevent re-rendering what is already active
    if (clickedUrl === previousClickedUrl) return;

    updateSidebarSelection(item);

    const eventType = clickedUrl === window.location.href ? "LIVE" : "ARCHIVE";
    window.dispatchEvent(
        new CustomEvent("gemini-history-swap", {
            detail: { mode: eventType, url: clickedUrl },
        }),
    );

    previousClickedUrl = clickedUrl;
}

/**
 * Updates the visual selection state for sidebar items.
 * @param {HTMLElement} targetItem - The element to highlight.
 */
function updateSidebarSelection(targetItem) {
    // Remove highlight from whichever item currently has it
    const currentlySelected = document.querySelector(
        ".local-history-node.selected",
    );
    if (currentlySelected) {
        currentlySelected.classList.remove("selected");
    }

    // Add highlight to the new item if one was provided
    targetItem.classList.add("selected");
}
