import { getRecentChatList } from "../db.js";

// The "North Star": Captured once on page load to identify the live session.
let realUrl = "";
let isArchiveShowing = false;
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

        window.addEventListener("gemini-history-real-url-updated", (e) => {
            realUrl = e.detail.url;

            if (!scroller.classList.contains("disable-scroll")) {
                clearLocalNodes();
                renderLocalHistory();
            }
        });

        // Initial check: if sidebar is already open
        if (!scroller.classList.contains("disable-scroll")) {
            renderLocalHistory();
        }

        // Watch for Sidebar Open/Close
        const observer = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                if (mutation.attributeName === "class") {
                    if (scroller.classList.contains("disable-scroll")) {
                        clearLocalNodes();
                    } else {
                        renderLocalHistory();
                    }
                }
            }
        });

        observer.observe(scroller, { attributes: true });

        // Sync from other tabs
        bc.onmessage = (msg) => {
            if (
                msg.data.type === "SYNC_HISTORY" &&
                !scroller.classList.contains("disable-scroll")
            ) {
                clearLocalNodes();
                renderLocalHistory();
            }
        };

        scroller.addEventListener("click", handleSidebarClick);

        console.log("Gemini Local History: Sidebar initialized.");
    }, 100);
}
/**
 * Renders the Local History section
 */
async function renderLocalHistory() {
    const scroller = document.querySelector("infinite-scroller");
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

        itemTitleNode.innerText = record.title;

        itemNode.classList.add("local-history-node");
        itemTitleNode.classList.add("local-history-title-node");
        itemNode.setAttribute("data-local-url", record.url);

        // Apply Electric Green if this item matches the live session truth
        if (record.url === realUrl) {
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
/* Helper
 *
 * Wraps a template with a div
 * returns the template as an element
 * */
function createTemplateNode(template) {
    const wrapper = document.createElement("div");
    wrapper.innerHTML = template;
    return wrapper.firstElementChild;
}

/**
 * Cleanup injected elements
 */
function clearLocalNodes() {
    document.querySelectorAll(".local-history-node").forEach((n) => n.remove());
}

/**
 * Click Handler with Logic Guards
 */
async function handleSidebarClick(e) {
    const item = e.target.closest("[data-local-url]");
    if (!item) return;

    e.preventDefault();
    const clickedUrl = item.getAttribute("data-local-url");
    const currentBrowserUrl = window.location.href;

    // Guard: Prevent re-rendering what is already active
    if (clickedUrl === realUrl && !isArchiveShowing) return;
    if (clickedUrl === currentBrowserUrl && isArchiveShowing) return;

    if (clickedUrl === realUrl) {
        isArchiveShowing = false;

        // Restore hash from the global session truth
        history.replaceState(null, "", realUrl);
        window.dispatchEvent(
            new CustomEvent("gemini-history-swap", {
                detail: { mode: "LIVE" },
            }),
        );
    } else {
        isArchiveShowing = true;
        // Set hash to navigate to the Archive
        history.replaceState(null, "", clickedUrl);
        window.dispatchEvent(
            new CustomEvent("gemini-history-swap", {
                detail: { mode: "ARCHIVE", url: clickedUrl },
            }),
        );
    }
}
