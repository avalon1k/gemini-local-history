// import { getRecentChatList } from "../db.js";

// The "North Star": Captured once on page load to identify the live session.
let liveSessionUrl = "";
let isArchiveShowing = false;
const bc = new BroadcastChannel("gemini_local_history");

const HEADER_TEMPLATE = `
<div class="title-container" style="visibility: visible; margin-top: 15px;">
    <h1 class="title gds-label-l side-nav-style-updates">Local History</h1>
</div>`;

const ITEM_TEMPLATE = `
<div class="conversations-container" style="cursor: pointer;">
    <div class="conversation-items-container side-nav-opened">
        <a class="mat-ripple conversation" role="button">
            <div class="conversation-title gds-label-l" dir="ltr">
                <span class="title-text"></span>
                <div class="conversation-title-cover"></div>
            </div>
        </a>
    </div>
</div>`;

/**
 * Initializes the Sidebar Observer and state
 */
function initSidebar() {
    const scroller = document.querySelector("infinite-scroller");
    if (!scroller) return;

    // Capture the initial truth.
    liveSessionUrl = window.location.href;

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
                    // UPDATE: Refresh the live session URL whenever sidebar opens
                    liveSessionUrl = window.location.href;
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
            clearLocalNodes(); // Refresh DOM on sync
            renderLocalHistory();
        }
    };

    scroller.addEventListener("click", handleSidebarClick);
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
    const headerWrapper = document.createElement("div");
    headerWrapper.innerHTML = HEADER_TEMPLATE;
    const headerNode = headerWrapper.firstElementChild;
    headerNode.classList.add("local-history-node");
    fragment.appendChild(headerNode);

    // 2. Create Items
    records.forEach((record) => {
        const itemWrapper = document.createElement("div");
        itemWrapper.innerHTML = ITEM_TEMPLATE;
        const itemNode = itemWrapper.firstElementChild;

        itemNode.classList.add("local-history-node");
        itemNode.setAttribute("data-local-url", record.url);
        itemNode.querySelector(".title-text").innerText = record.title;

        // Apply Electric Green if this item matches the live session truth
        if (record.url === liveSessionUrl) {
            itemNode.classList.add("local-active-border");
        }

        fragment.appendChild(itemNode);
    });

    // 3. Injection Logic
    const convList = scroller.querySelector("conversations-list");
    const gradient = scroller.querySelector(".bottom-gradient-container");

    // Climb UP from the specific button to find the container to delete
    const nagButton = scroller.querySelector(
        '[data-test-id="bard-activity-disabled-button"]',
    );
    const nagBox = nagButton ? nagButton.closest(".chat-history") : null;

    if (convList) {
        // Scenario A: Activity ON
        convList.appendChild(fragment);
    } else if (gradient) {
        // Scenario B: Activity OFF
        if (nagBox) nagBox.remove();
        scroller.insertBefore(fragment, gradient);
    }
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
    if (clickedUrl === liveSessionUrl && !isArchiveShowing) return;
    if (clickedUrl === currentBrowserUrl && isArchiveShowing) return;

    if (clickedUrl === liveSessionUrl) {
        isArchiveShowing = false;
        // Restore hash from the global session truth
        window.location.hash = liveSessionUrl.split("#")[1] || "";
        window.dispatchEvent(
            new CustomEvent("gemini-history-swap", {
                detail: { mode: "LIVE" },
            }),
        );
    } else {
        isArchiveShowing = true;
        // Set hash to navigate to the Archive
        window.location.hash = clickedUrl.split("#")[1] || "";
        window.dispatchEvent(
            new CustomEvent("gemini-history-swap", {
                detail: { mode: "ARCHIVE", url: clickedUrl },
            }),
        );
    }
}
