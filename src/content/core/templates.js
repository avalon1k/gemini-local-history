/* src/content/core/templates.js */

export const Sidebar = {
    HEADER: `
<div class="title-container glh-sidebar glh-element">
    <h1 class="title glh-sidebar gds-label-l">Local History</h1>
</div>`,

    ITEM: `
<div class="conversation-items-container glh-sidebar side-nav-opened glh-element">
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

    // do not put glh-sidebar on anything in this shim.
    SHIMMED_CONVERSATION_LIST: `
<div class="chat-history-list glh-element">
    <conversations-list 
        data-test-id="all-conversations"
        class="sidenav-style-updates ia-redesign side-nav-style-updates">
    </conversations-list>
</div>`,

    CONVERSATION_CONTAINER: `
<div role="region" class="glh-sidebar conversations-container glh-element" id="conversations-list-0"></div>`,
};

export const Views = {
    GLH_PROGRESS_BAR_WRAPPER: `
    <div class="glh-progress-bar-wrapper glh-element">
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

export const Overlay = {
    ITEM_MENU_DIALOG: `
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
    DELETE_DIALOG: `
<div
    class="cdk-overlay-backdrop cdk-overlay-backdrop-noop-animation cdk-overlay-dark-backdrop cdk-overlay-backdrop-showing">
</div>
<div class="cdk-global-overlay-wrapper" dir="ltr" style="justify-content: center; align-items: center;">
    <div id="cdk-overlay-5" class="cdk-overlay-pane mat-mdc-dialog-panel"
        style="width: calc(-48px + 100vw); max-width: 600px; position: static;">
        <div tabindex="0" class="cdk-visually-hidden cdk-focus-trap-anchor" aria-hidden="true"></div>
        <mat-dialog-container tabindex="-1"
            class="mat-mdc-dialog-container mdc-dialog cdk-dialog-container mdc-dialog--open _mat-animation-noopable mat-mdc-dialog-container-with-actions"
            id="mat-mdc-dialog-1" role="dialog" aria-modal="false" aria-label="Delete chat">
            <div class="mat-mdc-dialog-inner-container mdc-dialog__container">
                <div class="mat-mdc-dialog-surface mdc-dialog__surface"><message-dialog _nghost-ng-c2311401154=""
                        class="mat-mdc-dialog-component-host ng-star-inserted">
                        <h1 _ngcontent-ng-c2311401154="" mat-dialog-title="" data-test-id="message-dialog-title"
                            class="mat-mdc-dialog-title mdc-dialog__title" id="mat-mdc-dialog-title-1">Delete chat?</h1>
                        <mat-dialog-content _ngcontent-ng-c2311401154=""
                            class="mat-mdc-dialog-content mdc-dialog__content"><span _ngcontent-ng-c2311401154=""
                                data-test-id="message-dialog-content" class="message-dialog-content">
                                <p data-sourcepos="1:1-1:111">This will delete prompts, responses, and feedback from
                                    your Gemini Apps Activity, plus any content you created.</p>
                            </span><a _ngcontent-ng-c2311401154="" target="_blank" rel="noopener"
                                data-test-id="message-url" externallink="" _nghost-ng-c2116618834=""
                                href="https://support.google.com/gemini?p=deleted_chats&amp;authuser=1"
                                class="ng-star-inserted"><span _ngcontent-ng-c2116618834="" data-test-id="content"
                                    class="link-content ng-star-inserted"> Learn more
                                </span><span _ngcontent-ng-c2116618834="" class="cdk-visually-hidden ng-star-inserted">
                                    Opens in a new window
                                </span></a></mat-dialog-content><mat-dialog-actions _ngcontent-ng-c2311401154=""
                            align="end"
                            class="mat-mdc-dialog-actions mdc-dialog__actions mat-mdc-dialog-actions-align-end"><button
                                _ngcontent-ng-c2311401154="" mat-button="" color="primary" data-test-id="cancel-button"
                                class="mdc-button mat-mdc-button-base mat-mdc-button mat-primary _mat-animation-noopable ng-star-inserted"
                                mat-ripple-loader-uninitialized=""
                                mat-ripple-loader-class-name="mat-mdc-button-ripple"><span
                                    class="mat-mdc-button-persistent-ripple mdc-button__ripple"></span><span
                                    class="mdc-button__label"> Cancel </span><span
                                    class="mat-focus-indicator"></span><span
                                    class="mat-mdc-button-touch-target"></span></button><button
                                _ngcontent-ng-c2311401154="" mat-button="" color="primary" data-test-id="confirm-button"
                                class="mdc-button mat-mdc-button-base mat-mdc-button mat-primary _mat-animation-noopable ng-star-inserted"
                                mat-ripple-loader-uninitialized="" mat-ripple-loader-class-name="mat-mdc-button-ripple"
                                jslog="186009;track:generic_click,impression;BardVeMetadataKey:[null,null,null,null,null,null,null,[&quot;c_6faee7d4d01b9e51&quot;,null,0]];mutable:true"><span
                                    class="mat-mdc-button-persistent-ripple mdc-button__ripple"></span><span
                                    class="mdc-button__label"> Delete </span><span
                                    class="mat-focus-indicator"></span><span
                                    class="mat-mdc-button-touch-target"></span></button></mat-dialog-actions>
                    </message-dialog></div>
            </div>
        </mat-dialog-container>
        <div tabindex="0" class="cdk-visually-hidden cdk-focus-trap-anchor" aria-hidden="true"></div>
    </div>
</div>`,
    RENAME_DIALOG: `
<div
    class="cdk-overlay-backdrop cdk-overlay-backdrop-noop-animation cdk-overlay-dark-backdrop cdk-overlay-backdrop-showing">
</div>
<div class="cdk-global-overlay-wrapper" dir="ltr" style="justify-content: center; align-items: center;">
    <div id="cdk-overlay-7" class="cdk-overlay-pane mat-mdc-dialog-panel"
        style="width: 512px; max-width: 512px; position: static;">
        <div tabindex="0" class="cdk-visually-hidden cdk-focus-trap-anchor" aria-hidden="true"></div>
        <mat-dialog-container tabindex="-1"
            class="mat-mdc-dialog-container mdc-dialog cdk-dialog-container mdc-dialog--open _mat-animation-noopable mat-mdc-dialog-container-with-actions"
            id="mat-mdc-dialog-2" role="dialog" aria-modal="false" aria-labelledby="mat-mdc-dialog-title-2">
            <div class="mat-mdc-dialog-inner-container mdc-dialog__container">
                <div class="mat-mdc-dialog-surface mdc-dialog__surface"><edit-title-dialog _nghost-ng-c2986760901=""
                        class="mat-mdc-dialog-component-host ng-star-inserted">
                        <div _ngcontent-ng-c2986760901="" class="dialog-header">
                            <h2 _ngcontent-ng-c2986760901="" mat-dialog-title=""
                                class="mat-mdc-dialog-title mdc-dialog__title" id="mat-mdc-dialog-title-2">Rename this
                                chat</h2>
                        </div><mat-dialog-content _ngcontent-ng-c2986760901=""
                            class="mat-mdc-dialog-content mdc-dialog__content">
                            <div _ngcontent-ng-c2986760901="" class="dialog-content">
                                <div _ngcontent-ng-c2986760901="" class="title-input-row" data-protonpass-form="">
                                    <mat-form-field _ngcontent-ng-c2986760901="" appearance="outline"
                                        subscriptsizing="dynamic"
                                        class="mat-mdc-form-field title-form-field mat-mdc-form-field-type-mat-input mat-form-field-appearance-outline mat-primary ng-valid ng-touched">
                                        <div
                                            class="mat-mdc-text-field-wrapper mdc-text-field mdc-text-field--outlined mdc-text-field--no-label">
                                            <div class="mat-mdc-form-field-flex">
                                                <div matformfieldnotchedoutline=""
                                                    class="mdc-notched-outline mdc-notched-outline--no-label ng-star-inserted">
                                                    <div class="mat-mdc-notch-piece mdc-notched-outline__leading"></div>
                                                    <div class="mat-mdc-notch-piece mdc-notched-outline__notch">
                                                        </div>
                                                    <div class="mat-mdc-notch-piece mdc-notched-outline__trailing">
                                                    </div>
                                                </div>
                                                <div class="mat-mdc-form-field-infix"><input
                                                        _ngcontent-ng-c2986760901="" matinput=""
                                                        data-test-id="edit-title-input"
                                                        class="mat-mdc-input-element mat-mdc-form-field-input-control mdc-text-field__input ng-pristine ng-valid cdk-text-field-autofill-monitored ng-touched"
                                                        aria-label="Rename this chat" id="mat-input-0"
                                                        aria-invalid="false" aria-required="false" maxlength="128">
                                                </div>
                                            </div>
                                        </div>
                                        <div aria-atomic="true" aria-live="polite"
                                            class="mat-mdc-form-field-subscript-wrapper mat-mdc-form-field-bottom-align mat-mdc-form-field-subscript-dynamic-size">
                                            <div class="mat-mdc-form-field-hint-wrapper ng-star-inserted">
                                                <div class="mat-mdc-form-field-hint-spacer"></div>
                                            </div>
                                        </div>
                                    </mat-form-field></div>
                            </div>
                        </mat-dialog-content><mat-dialog-actions _ngcontent-ng-c2986760901="" align="end"
                            class="mat-mdc-dialog-actions mdc-dialog__actions mat-mdc-dialog-actions-align-end"><button
                                _ngcontent-ng-c2986760901="" mat-button="" mat-dialog-close="" color="primary"
                                class="mdc-button mat-mdc-button-base mat-mdc-button mat-primary _mat-animation-noopable ng-star-inserted"
                                mat-ripple-loader-uninitialized="" mat-ripple-loader-class-name="mat-mdc-button-ripple"
                                type="button"><span
                                    class="mat-mdc-button-persistent-ripple mdc-button__ripple"></span><span
                                    class="mdc-button__label"> Cancel </span><span
                                    class="mat-focus-indicator"></span><span
                                    class="mat-mdc-button-touch-target"></span></button><button
                                _ngcontent-ng-c2986760901="" mat-button="" data-test-id="save-button" color="primary"
                                class="mdc-button mat-mdc-button-base mat-mdc-button mat-primary mat-mdc-button-disabled _mat-animation-noopable ng-star-inserted"
                                mat-ripple-loader-uninitialized="" mat-ripple-loader-class-name="mat-mdc-button-ripple"
                                mat-ripple-loader-disabled="" jslog="186010;track:generic_click,impression"
                                disabled="true"><span
                                    class="mat-mdc-button-persistent-ripple mdc-button__ripple"></span><span
                                    class="mdc-button__label"><span
                                        _ngcontent-ng-c2986760901="">Rename</span></span><span
                                    class="mat-focus-indicator"></span><span
                                    class="mat-mdc-button-touch-target"></span></button></mat-dialog-actions>
                    </edit-title-dialog></div>
            </div>
        </mat-dialog-container>
        <div tabindex="0" class="cdk-visually-hidden cdk-focus-trap-anchor" aria-hidden="true"></div>
    </div>
</div>`,
};
