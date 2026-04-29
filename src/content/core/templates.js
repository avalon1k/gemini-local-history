/* src/content/core/templates.js */

export const Sidebar = {
    HEADER: `
<div class="title-container glh-sidebar">
    <h1 class="title glh-sidebar gds-label-l">Local History</h1>
</div>`,

    ITEM: `
<div class="conversation-items-container glh-sidebar side-nav-opened">
  <a class="conversation glh-sidebar" role="button">
    <div class="conversation-title gds-label-l glh-sidebar"></div>
    <div class="glh-trailing-spacer glh-sidebar" aria-hidden="true"></div>
  </a>
</div>`,

    // do not put glh-sidebar on anything in this shim.
    SHIMMED_CONVERSATION_LIST: `
<div class="chat-history-list">
    <conversations-list 
        data-test-id="all-conversations"
        class="sidenav-style-updates ia-redesign side-nav-style-updates">
    </conversations-list>
</div>`,

    CONVERSATION_CONTAINER: `
<div role="region" class="glh-sidebar conversations-container" id="conversations-list-0"></div>`,
};

export const Views = {
    // unused due to manual cloning
    ARCHIVE_VIEW: `
        <div id="archiveView" style="display: none;">
            <div id="archiveChatHistory">
                <div id="archiveScroller"></div>
            </div>
        </div>
    `,
};
