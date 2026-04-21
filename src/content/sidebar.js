import { getRecentChatList } from "../db.js";

// The "North Star": This is the real chat session the tab was born with.
let liveSessionUrl = "";
let isArchiveShowing = false;
const bc = new BroadcastChannel("gemini_local_history");

const HEADER_TEMPLATE = `
<div class="local-history-node title-container" style="visibility: visible; margin-top: 15px;">
    <h1 class="title gds-label-l side-nav-style-updates">Local History</h1>
</div>`;

const ITEM_TEMPLATE = `
<div class="local-history-node conversations-container" style="cursor: pointer;">
    <div class="conversation-items-container side-nav-opened">
        <a class="mat-ripple conversation" role="button">
            <div class="conversation-title gds-label-l" dir="ltr">
                <span class="title-text"></span>
                <div class="conversation-title-cover"></div>
            </div>
        </a>
    </div>
</div>`;

export function initSidebar() {
    const scroller = document.querySelector("infinite-scroller");
    if (!scroller) return;

    // Capture the session truth immediately
    liveSessionUrl = window.location.href;

    if (!scroller.classList.contains("disable-scroll")) {
        renderLocalHistory();
    }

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

    bc.onmessage = (msg) => {
        if (
            msg.data.type === "SYNC_HISTORY" &&
            !scroller.classList.contains("disable-scroll")
        ) {
            clearLocalNodes(); // Force refresh for broadcast
            renderLocalHistory();
        }
    };

    scroller.addEventListener("click", handleSidebarClick);
}

export async function renderLocalHistory() {
    const scroller = document.querySelector("infinite-scroller");
    const records = await getRecentChatList(25);
    const currentBrowserUrl = window.location.href;

    if (records.length === 0) return;

    const fragment = document.createDocumentFragment();

    // Header
    const headerWrapper = document.createElement("div");
    headerWrapper.innerHTML = HEADER_TEMPLATE;
    fragment.appendChild(headerWrapper.firstElementChild);

    // Items
    records.forEach((record) => {
        const itemWrapper = document.createElement("div");
        itemWrapper.innerHTML = ITEM_TEMPLATE;
        const itemNode = itemWrapper.firstElementChild;

        itemNode.setAttribute("data-local-url", record.url);
        itemNode.querySelector(".title-text").innerText = record.title;

        // Apply Electric Green if this item is the LIVE session
        if (record.url === liveSessionUrl) {
            itemNode.classList.add("local-active-border");
        }

        fragment.appendChild(itemNode);
    });

    const convList = scroller.querySelector("conversations-list");
    const gradient = scroller.querySelector(".bottom-gradient-container");
    const nagBox = scroller.querySelector(".chat-history"); // Direct target

    if (convList) {
        convList.appendChild(fragment);
    } else if (gradient) {
        if (
            nagBox &&
            nagBox.querySelector(
                '[data-test-id="bard-activity-disabled-button"]',
            )
        ) {
            nagBox.remove();
        }
        scroller.insertBefore(fragment, gradient);
    }
}

function clearLocalNodes() {
    document.querySelectorAll(".local-history-node").forEach((n) => n.remove());
}

async function handleSidebarClick(e) {
    const item = e.target.closest("[data-local-url]");
    if (!item) return;

    e.preventDefault();
    const clickedUrl = item.getAttribute("data-local-url");
    const currentBrowserUrl = window.location.href;

    // 1. Guard: If clicking the LIVE item while already on LIVE view
    if (clickedUrl === liveSessionUrl && !isArchiveShowing) return;

    // 2. Guard: If clicking the same ARCHIVE item we are already viewing
    if (clickedUrl === currentBrowserUrl && isArchiveShowing) return;

    if (clickedUrl === liveSessionUrl) {
        isArchiveShowing = false;
        // Strip hash to reflect live URL
        window.location.hash = "";
        window.dispatchEvent(
            new CustomEvent("gemini-history-swap", {
                detail: { mode: "LIVE" },
            }),
        );
    } else {
        isArchiveShowing = true;
        // Update hash for forward/back support
        window.location.hash = clickedUrl.split("#")[1] || "";
        window.dispatchEvent(
            new CustomEvent("gemini-history-swap", {
                detail: { mode: "ARCHIVE", url: clickedUrl },
            }),
        );
    }
}
