/* src/content/core/templates.js */

// TODO: "The Critique: You’ve focused 100% on the Visual 1:1. However, looking at templates.js, your custom elements likely lack the proper aria-labels, role="button", and keyboard tab-indexing that Google’s native elements have."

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
        <div class="conversation-actions-container side-nav-opened glh-sidebar">
            <button type="button" class="glh-sidebar mat-mdc-menu-trigger conversation-actions-menu-button"
                data-test-id="actions-menu-button" aria-label="More options" aria-haspopup="menu" aria-expanded="false">
                <gem-icon class="glh-sidebar" size="large" data-test-id="actions-menu-icon gds-icon-l">
                    <mat-icon role="img"
                        class="glh-sidebar mat-icon notranslate gds-icon-l google-symbols mat-ligature-font mat-icon-no-color"
                        aria-hidden="true" data-mat-icon-type="font" data-mat-icon-name="more_vert"
                        fonticon="more_vert"></mat-icon>
                </gem-icon>
            </button>
        </div>
    </div>`,

    ITEM_MENU: `
    <div class="cdk-overlay-backdrop cdk-overlay-transparent-backdrop cdk-overlay-backdrop-showing"></div>
    <div class="cdk-overlay-connected-position-bounding-box" dir="ltr">
        <div class="cdk-overlay-pane">
            <div class="mat-mdc-menu-panel conversation-actions-menu" role="menu" tabindex="-1">
                <div class="mat-mdc-menu-content">
                    <button class="mat-mdc-menu-item mat-focus-indicator" role="menuitem" tabindex="0"
                        data-test-id="download-button">
                        <span class="mat-mdc-menu-item-text">
                            <gem-icon size="large" class="gem-menu-item-icon">
                                <mat-icon role="img" class="mat-icon notranslate gds-icon-l google-symbols"
                                    aria-hidden="true" fonticon="download"></mat-icon>
                            </gem-icon>
                            <span class="gds-body-m gem-menu-item-label">Download</span>
                        </span>
                        <div class="mat-ripple mat-mdc-menu-ripple"></div>
                    </button>
                    <button class="mat-mdc-menu-item mat-focus-indicator" role="menuitem" tabindex="0"
                        data-test-id="pin-button">
                        <span class="mat-mdc-menu-item-text">
                            <gem-icon size="large" class="gem-menu-item-icon">
                                <mat-icon role="img" class="mat-icon notranslate gds-icon-l google-symbols"
                                    aria-hidden="true" fonticon="push_pin"></mat-icon>
                            </gem-icon>
                            <span class="gds-body-m gem-menu-item-label">Pin</span>
                        </span>
                        <div class="mat-ripple mat-mdc-menu-ripple"></div>
                    </button>
                    <button class="mat-mdc-menu-item mat-focus-indicator" role="menuitem" tabindex="0"
                        data-test-id="rename-button">
                        <span class="mat-mdc-menu-item-text">
                            <gem-icon size="large" class="gem-menu-item-icon">
                                <mat-icon role="img" class="mat-icon notranslate gds-icon-l google-symbols"
                                    aria-hidden="true" fonticon="edit"></mat-icon>
                            </gem-icon>
                            <span class="gds-body-m gem-menu-item-label">Rename</span>
                        </span>
                        <div class="mat-ripple mat-mdc-menu-ripple"></div>
                    </button>
                    <button class="mat-mdc-menu-item mat-focus-indicator" role="menuitem" tabindex="0"
                        data-test-id="delete-button">
                        <span class="mat-mdc-menu-item-text">
                            <gem-icon size="large" class="gem-menu-item-icon">
                                <mat-icon role="img" class="mat-icon notranslate gds-icon-l google-symbols"
                                    aria-hidden="true" fonticon="delete"></mat-icon>
                            </gem-icon>
                            <span class="gds-body-m gem-menu-item-label">Delete</span>
                        </span>
                        <div class="mat-ripple mat-mdc-menu-ripple"></div>
                    </button>
                </div>
            </div>
        </div>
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
    GLH_PROGRESS_BAR_WRAPPER: `
    <div class="glh-progress-bar-wrapper">
        <mat-progress-bar role="progressbar" 
            mode="determinate" 
            class="mat-mdc-progress-bar mdc-linear-progress mat-primary">
            <div aria-hidden="true" class="mdc-linear-progress__buffer">
                <div class="mdc-linear-progress__buffer-bar" style="flex-basis: 100%;"></div>
            </div>
            <div aria-hidden="true" class="mdc-linear-progress__bar mdc-linear-progress__primary-bar">
                <span class="mdc-linear-progress__bar-inner"></span>
            </div>
        </mat-progress-bar>
    </div>`,
};
