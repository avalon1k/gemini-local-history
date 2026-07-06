/* core/selectors.js */

/**
 * @typedef {keyof typeof Gemini} GeminiSelector
 */

/**
 * Enum for unstable Gemini selectors.
 * @readonly
 * @enum {string}
 */
export const Gemini = Object.freeze({
    SIDEBAR_NAG_BOX: '[data-test-id="bard-activity-disabled-message"]',
    SIDEBAR_NATIVE_CHAT_HISTORY:
        'infinite-scroller:not([data-test-id="chat-history-container"]) > .chat-history',
    SIDEBAR_NATIVE_CHATS:
        'expandable-section[data-test-id="chats-expandable-section"]',
    SIDEBAR_NATIVE_NOTEBOOK:
        'expandable-section[data-test-id="notebooks-expandable-section"]:not(.glh-element)',
    SIDEBAR_SCROLLER:
        'infinite-scroller:not([data-test-id="chat-history-container"], #archiveScroller)',
    SIDEBAR_CONVERSATION_ITEMS_CONTAINER: ".conversation-items-container",
    SIDEBAR_CONVERSATION_ACTIONS_CONTAINER: ".conversation-actions-container",
    SIDEBAR_CONVERSATION_ACTIONS_MENU_BUTTON:
        ".conversation-actions-menu-button",
    SIDEBAR_CONVERSATIONS_CONTAINER: ".conversations-container",

    OVERLAY_CONTAINER: ".cdk-overlay-container",
    OVERLAY_CDK_OVERLAY_CONNECTED_POSITION_BOUNDING_BOX:
        ".cdk-overlay-connected-position-bounding-box",
    OVERLAY_CDK_OVERLAY_BACKDROP: ".cdk-overlay-backdrop",
    OVERLAY_ITEM_MENU_DIALOG_MAT_MDC_MENU_PANEL: ".mat-mdc-menu-panel",
    OVERLAY_ITEM_MENU_DIALOG_MAT_MDC_MENU_ITEM: ".mat-mdc-menu-item",
    OVERLAY_NEW_CHAT_DIALOG_CONTAINER: 'mat-dialog-container[role="dialog"]',
    OVERLAY_NEW_CHAT_DIALOG_CONFIRM_BUTTON: '[data-test-id="confirm-button"]',
    OVERLAY_RENAME_DIALOG_CANCEL_BUTTON: "[mat-dialog-close]",
    OVERLAY_RENAME_DIALOG_RENAME_BUTTON: '[data-test-id="save-button"]',
    OVERLAY_RENAME_DIALOG_INPUT: '[data-test-id="edit-title-input"]',
    OVERLAY_DELETE_DIALOG_CANCEL: '[data-test-id="cancel-button"]',
    OVERLAY_DELETE_DIALOG_CONFIRM: '[data-test-id="confirm-button"]',

    INPUT_GRADIENT: ".content-container > chat-window",
    INPUT_CONTAINER: "chat-window input-container",
    INPUT_FIELDSET: "input-container fieldset.input-area-container",

    CHAT_STAGE_ABOVE_WINDOW_DESKTOP: "bard-sidenav-content",
    CHAT_STAGE_ABOVE_WINDOW_MOBILE: ".main-content .content-container",
    CHAT_STAGE_WINDOW: "chat-window-content",
    CHAT_STAGE_SCROLLER:
        'infinite-scroller[data-test-id="chat-history-container"]',
    CHAT_STAGE_HISTORY: "#chat-history",
    CHAT_STAGE_AUTOSUGGEST_SCRIM: ".autosuggest-scrim",
    CHAT_STAGE_TURN_CONTAINER: ".conversation-container",

    MODEL_RESPONSE_THUMB_UP_BUTTON: 'mat-icon[data-mat-icon-name="thumb_up"]',
    MODEL_RESPONSE_SOURCE_SIGNAL: "sources-sidebar-button",
    MODEL_RESPONSE_CITATION: "sources-carousel-inline",
    MODEL_RESPONSE_CITATION_LINK: 'mat-icon[data-mat-icon-name="link"]',
    MODEL_RESPONSE_CITATION_IMG: "img.icon.stacked",
    MODEL_RESPONSE_SOURCES_LIST: "sources-list",

    BARD_AVATAR_COMPLETION:
        'div.avatar_primary_animation[data-test-lottie-animation-status="completed"]',

    GOOGLE_ACCOUNT: 'a[href^="https://accounts.google.com/SignOutOptions"]',
    SEARCH_WINDOW_CONTAINER: ".search-window-container",
    SEARCH_INPUT: 'input[data-test-id="search-input"]',
    SEARCH_CONTAINER: ".search-container",
    SEARCH_INPUT_CONTAINER: ".search-input-container",
    SEARCH_NO_RECENT_CONVERSATIONS: ".no-recent-conversations",
    SEARCH_ZERO_STATE: "search-zero-state",

    SIDEBAR_NEW_CHAT_BUTTON: 'a[href="/app"]',
    GLOBAL_CLICK_NEW_CHAT_CONFIRM:
        '[data-test-id="confirm-button"]:not(.glh-confirm-btn)',
    GLOBAL_CLICK_VIDEOS: 'a[href="/videos"]',
    GLOBAL_CLICK_MOBILE_BACK:
        'search-bar gem-icon-button[data-test-id="clear-button"]',
    GLOBAL_CLICK_TEMPORARY_CHAT: '[data-test-id="temp-chat-button"]',

    LIBRARY_ROUTE_ANCHOR: "disclaimer mat-icon",
});
