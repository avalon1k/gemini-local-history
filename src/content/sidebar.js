import { getRecentChatList } from "../db.js";

// State to track if we are currently looking at an archive
let isArchiveShowing = false;
const bc = new BroadcastChannel("gemini_local_history");

// Templates as strings
const HEADER_TEMPLATE = `
<div class="local-history-header title-container ng-tns-c3252256114-11" style="visibility: visible; margin-top: 15px;">
    <h1 class="title gds-label-l ng-tns-c3252256114-11 side-nav-style-updates">Local History</h1>
</div>`;

const ITEM_TEMPLATE = `
<div class="local-history-item conversations-container ng-star-inserted" style="cursor: pointer;">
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
 * Initializes the Sidebar Observer and initial check
 */
export function initSidebar() {
    const scroller = document.querySelector("infinite-scroller");
    if (!scroller) return;

    // 1. Initial Load Check
    if (!scroller.classList.contains("disable-scroll")) {
        renderLocalHistory();
    }

    // 2. Watch for Open/Close via class toggle
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            if (mutation.attributeName === "class") {
                const isClosed = scroller.classList.contains("disable-scroll");
                if (isClosed) {
                    clearLocalNodes();
                } else {
                    renderLocalHistory();
                }
            }
        });
    });

    observer.observe(scroller, { attributes: true });

    // 3. Listen for sync updates from other tabs
    bc.onmessage = (msg) => {
        if (
            msg.data.type === "SYNC_HISTORY" &&
            !scroller.classList.contains("disable-scroll")
        ) {
            renderLocalHistory();
        }
    };

    // 4. Global Click Listener (Event Delegation)
    scroller.addEventListener("click", handleSidebarClick);
}

/**
 * Renders the Local History section
 */
export async function renderLocalHistory() {
    clearLocalNodes(); // Always start clean

    const scroller = document.querySelector("infinite-scroller");
    const records = await getRecentChatList(20);
    const currentSessionURL = window.location.href;

    if (records.length === 0) return;

    // Create a fragment to avoid multiple layout reflows
    const fragment = document.createDocumentFragment();

    // Add Header
    const headerWrapper = document.createElement("div");
    headerWrapper.innerHTML = HEADER_TEMPLATE.trim();
    const headerNode = headerWrapper.firstChild;
    headerNode.classList.add("local-history-node");
    fragment.appendChild(headerNode);

    // Add Items
    records.forEach((record) => {
        const itemWrapper = document.createElement("div");
        itemWrapper.innerHTML = ITEM_TEMPLATE.trim();
        const itemNode = itemWrapper.firstChild;

        itemNode.classList.add("local-history-node");
        itemNode.setAttribute("data-local-url", record.url);

        // Set Title
        itemNode.querySelector(".title-text").innerText = record.title;

        // Electric Green Border Logic
        if (record.url === currentSessionURL) {
            itemNode.classList.add("local-active-border");
        }

        fragment.appendChild(itemNode);
    });

    // 5. Injection Scenario Logic
    const convList = scroller.querySelector("conversations-list");
    const gradient = scroller.querySelector(".bottom-gradient-container");
    const nagBox = scroller
        .querySelector('[data-test-id="bard-activity-disabled-button"]')
        ?.closest(".chat-history");

    if (convList) {
        // Scenario A: Activity ON - Append after the first child (Native Header)
        convList.appendChild(fragment);
    } else {
        // Scenario B: Activity OFF
        if (nagBox) nagBox.remove(); // Kill the nag
        if (gradient) {
            scroller.insertBefore(fragment, gradient); // Insert above gradient
        } else {
            scroller.appendChild(fragment);
        }
    }
}

/**
 * Removes all injected local nodes
 */
function clearLocalNodes() {
    document.querySelectorAll(".local-history-node").forEach((n) => n.remove());
}

/**
 * Click Handler
 */
async function handleSidebarClick(e) {
    const item = e.target.closest(".local-history-item");
    if (!item) return;

    e.preventDefault();
    const clickedUrl = item.getAttribute("data-local-url");
    const currentSessionURL = window.location.href;

    // Logic Guard
    if (clickedUrl === currentSessionURL) {
        if (!isArchiveShowing) return; // Already on live view

        // Restore Active View
        switchToLiveView();
    } else {
        // Switch to Archive View
        await switchToArchiveView(clickedUrl);
    }
}

async function switchToLiveView() {
    isArchiveShowing = false;
    // Dispatch custom event for renderer.js to handle DOM swapping
    window.dispatchEvent(
        new CustomEvent("gemini-history-swap", {
            detail: { mode: "LIVE" },
        }),
    );
}

async function switchToArchiveView(url) {
    isArchiveShowing = true;
    // Update hash without triggering reload
    window.location.hash = url.split("#")[1] || "";

    window.dispatchEvent(
        new CustomEvent("gemini-history-swap", {
            detail: { mode: "ARCHIVE", url: url },
        }),
    );
}
