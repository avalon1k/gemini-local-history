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
    CONVERSATION_LIST: "conversations-list",
    NAG_BOX: '[data-test-id="bard-activity-disabled-message"]',
    SIDEBAR_SCROLLER:
        'infinite-scroller:not([data-test-id="chat-history-container"])',

    OVERLAY_CONTAINER: ".cdk-overlay-container",
    NEW_CHAT_DIALOG_CONTAINER: 'mat-dialog-container[role="dialog"]',
    NEW_CHAT_CONFIRM_BUTTON: '[data-test-id="confirm-button"]',

    CHAT_STAGE_SCROLLER:
        'infinite-scroller[data-test-id="chat-history-container"]',
    CHAT_HISTORY: "#chat-history",
    THUMB_UP_BUTTON: "thumb-up-button",
    TURN_CONTAINER: ".conversation-container",
    AUTOSUGGEST_SCRIM: ".autosuggest-scrim",
});

/**
 * WARN: DO NOT USE! (REFERENCE ONLY)
 * @readonly
 * @enum {Event}
 */
export const Custom = Object.freeze({
    SIDEBAR: "glh-sidebar",
    SIDEBAR_SELECTED: ".glh-sidebar.selected",
    SIDEBAR_URL: "data-glh-sidebar-url",
    ACTIVE: "active",

    ARCHIVE_VIEW: "#archiveView",
    ARCHIVE_SCROLLER: "#archiveScroller",
    ARCHIVE_CHAT_HISTORY: "#archiveChatHistory",
});
