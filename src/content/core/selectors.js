/* core/selectors.js */

/**
 * @typedef {keyof typeof Gemini} GeminiSelector
 */

/**
 * @typedef {keyof typeof Custom} CustomSelector
 */

/**
 * Enum for unstable Gemini selectors.
 * @readonly
 * @enum {string}
 */
export const Gemini = Object.freeze({
    SIDEBAR_CONVERSATION_LIST: "conversations-list",
    SIDEBAR_NAG_BOX: '[data-test-id="bard-activity-disabled-message"]',
    SIDEBAR_SCROLLER:
        'infinite-scroller:not([data-test-id="chat-history-container"])',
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

    CHAT_STAGE_SCROLLER:
        'infinite-scroller[data-test-id="chat-history-container"]',
    CHAT_STAGE_HISTORY: "#chat-history",
    CHAT_STAGE_AUTOSUGGEST_SCRIM: ".autosuggest-scrim",
    CHAT_STAGE_TURN_CONTAINER: ".conversation-container",
    CHAT_STAGE_SIDENAV_CONTENT: "bard-sidenav-content",

    MODEL_RESPONSE_THUMB_UP_BUTTON: 'mat-icon[data-mat-icon-name="thumb_up"]',
    MODEL_RESPONSE_SOURCE_SIGNAL: "sources-sidebar-button",
    MODEL_RESPONSE_CITATION: "sources-carousel-inline",
    MODEL_RESPONSE_CITATION_LINK: 'mat-icon[data-mat-icon-name="link"]',
    MODEL_RESPONSE_CITATION_IMG: "img.icon.stacked",
    MODEL_RESPONSE_SOURCES_LIST: "sources-list",

    BARD_AVATAR_COMPLETION:
        'div.avatar_primary_animation[data-test-lottie-animation-status="completed"]',

    GOOGLE_ACCOUNT: 'a[href^="https://accounts.google.com/SignOutOptions"]',

    ACTIVITY_CHAT_HISTORY:
        'infinite-scroller:not([data-test-id="chat-history-container"]) .chat-history',

    SEARCH_WINDOW_CONTAINER: ".search-window-container",
    SEARCH_INPUT: 'input[data-test-id="search-input"]',
    SEARCH_CONTAINER: ".search-container",
    SEARCH_INPUT_CONTAINER: ".search-input-container",
    SEARCH_NO_RECENT_CONVERSATIONS: ".no-recent-conversations",
    SEARCH_ZERO_STATE: "search-zero-state",
});

/**
 * Custom GLH selectors. All values are valid querySelector strings.
 *
 * NOTE: `Custom.ELEMENT` is applied only to top-level extension-injected
 * DOM nodes (e.g. the shim wrapper, archiveView). It is the cleanup
 * marker used by `cleanupExtension()` to remove all GLH footprint on
 * extension disable or activity change.
 *
 * @readonly
 * @enum {string}
 */
export const Custom = Object.freeze({
    // Cleanup marker — top-level GLH nodes only
    ELEMENT: ".glh-element",

    // Sidebar injected elements
    SIDEBAR_ITEM: ".glh-sidebar",
    SIDEBAR_SELECTED: ".glh-selected",
    SIDEBAR_CONV_CONTAINER: "#conversations-list-0",
    HIDDEN_NAG_BOX: ".glh-hidden-nag-box",

    // View wrappers
    LIVE_VIEW: "#liveView",
    ARCHIVE_VIEW: "#archiveView",
    ARCHIVE_SCROLLER: "#archiveScroller",
    ARCHIVE_CHAT_HISTORY: "#archiveChatHistory",
    ARCHIVE_STYLE: "#archiveStyle",

    // Other injected UI
    PROGRESS_BAR: ".glh-progress-bar-wrapper",
});
