import { getRecentChatList } from "../db.js";

// The "North Star": Captured once on page load to identify the live session.
let liveSessionUrl = "";
let isArchiveShowing = false;
const bc = new BroadcastChannel("gemini_local_history");

const HEADER_TEMPLATE = `
<div class="title-container" style="visibility: visible; margin-top: 15px;">
    <h1 class="title gds-label-l side-nav-style-updates">Local History</h1>
</div>`;

/* 99% sure this is wrong somehow. It *IS* directly from the gemini DOM though. */
const ITEM_TEMPLATE = `<div _ngcontent-ng-c3252256114="" role="region" class="conversations-container ng-tns-c3252256114-11 ng-star-inserted"
    id="conversations-list-0">
    <div _ngcontent-ng-c3252256114=""
        class="conversation-items-container ng-tns-c3252256114-11 ng-star-inserted side-nav-opened"><!----><a
            _ngcontent-ng-c3252256114="" matripple="" tabindex="0" mattooltipposition="right" mattooltipshowdelay="300"
            data-test-id="conversation"
            class="mat-ripple mat-mdc-tooltip-trigger conversation ng-tns-c3252256114-11 ng-trigger ng-trigger-conversationListRevealAnimation mat-mdc-tooltip-disabled"
            href="/app/3f30ec3351eae4fe?pli=1" role="button"
            jslog="186014;track:generic_click;BardVeMetadataKey:[null,null,null,null,null,null,null,[&quot;c_3f30ec3351eae4fe&quot;,null,0,0]];mutable:true">
            <div _ngcontent-ng-c3252256114="" autotextdirection=""
                class="conversation-title gds-label-l ng-tns-c3252256114-11" dir="ltr"><!----><div
                    _ngcontent-ng-c3252256114="" class="conversation-title-cover ng-tns-c3252256114-11"></div>
            </div>
            <div _ngcontent-ng-c3252256114="" class="trailing-icon-container with-mat-icon ng-tns-c3252256114-11">
                <!----><!----><!---->
            </div>
        </a><!---->
        <div _ngcontent-ng-c3252256114=""
            class="conversation-actions-container ng-tns-c3252256114-11 side-nav-opened ng-star-inserted"><button
                _ngcontent-ng-c3252256114="" data-test-id="actions-menu-button"
                class="mat-mdc-menu-trigger conversation-actions-menu-button ng-tns-c3252256114-11"
                aria-label="" aria-haspopup="menu"
                aria-expanded="false"><mat-icon _ngcontent-ng-c3252256114="" role="img"
                    data-test-id="actions-menu-icon gds-icon-l"
                    class="mat-icon notranslate gds-icon-l ng-tns-c3252256114-11 google-symbols mat-ligature-font mat-icon-no-color"
                    aria-hidden="true" data-mat-icon-type="font" data-mat-icon-name="more_vert"
                    fonticon="more_vert"></mat-icon></button><!----><!----><mat-menu _ngcontent-ng-c3252256114=""
                lmmenutheme="" class=""><!----></mat-menu></div><!---->
    </div><!----><!---->
</div>`;

/**
 * Initializes the Sidebar Observer and state
 */
export function initSidebar() {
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

        const itemTitleNode = document.querySelector(
            '[data-test-id="conversation"] .conversation-title',
        );
        itemNode.classList.add("local-history-node");
        itemTitleNode.classList.add("local-history-title-node");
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
