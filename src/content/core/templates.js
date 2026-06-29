/* src/content/core/templates.js */

export const Sidebar = {
    // TODO: make both <expandable-section> arrows appear at all times when then are collapsed instead of on :hover
    // "Local Notebooks" and "Local History"

    SHIMMED_SIDEBAR: `
    <div class="glh-cleanup-sidebar">
<expandable-section id="glh-sidebar-shim" _ngcontent-ng-c942779932="" data-test-id="chats-expandable-section" storagekey="chats"
    _nghost-ng-c3635736960="" class="glh-element expanded ng-star-inserted">
    <button id="glh-expand-button" _ngcontent-ng-c3635736960=""
        data-test-id="expandable-section-toggle" class="expandable-section-header" aria-expanded="true"
        aria-controls="sidenav-section-content-chats" aria-label="Toggle Local History">
    <span _ngcontent-ng-c3635736960="" class="expandable-section-title gds-body-s">Local History</span>
    <gem-icon _ngcontent-ng-c3635736960=""
            class="toggle-icon" _nghost-ng-c206654976="">
    <mat-icon id="glh-expand-icon" _ngcontent-ng-c206654976="" role="img"
                class="mat-icon notranslate lm-icon-s mat-icon-no-color ng-star-inserted lumi-symbols mat-ligature-font"
                aria-hidden="true" data-mat-icon-type="font" data-mat-icon-name="keyboard_arrow_down"
                data-mat-icon-namespace="lumi-symbols" fonticon="keyboard_arrow_down">
    </mat-icon>
    </gem-icon>
    </button>
    <div _ngcontent-ng-c3635736960="" data-test-id="expandable-section-content" class="expandable-section-content"
        id="sidenav-section-content-chats">
        <div _ngcontent-ng-c3635736960="" class="expandable-section-content-inner">
            <div _ngcontent-ng-c942779932="" class="chat-history ng-star-inserted">
                <div _ngcontent-ng-c942779932="" class="chat-history-list ng-star-inserted">
    <conversations-list _ngcontent-ng-c942779932="" data-test-id="all-conversations" class="sidenav-style-updates ng-tns-c3836186471-25 ia-redesign side-nav-style-updates enable-sidenav-v2 lr26 ng-star-inserted" _nghost-ng-c3836186471="">
        <mat-nav-list id="glh-item-list" _ngcontent-ng-c3836186471="" role="navigation" gem-sidenav-list="" class="glh-item-list mat-mdc-nav-list mat-mdc-list-base mdc-list gds-sidenav-list ng-tns-c3836186471-25 ng-star-inserted" aria-disabled="false">
        </mat-nav-list>
    </conversations-list>
                    <div _ngcontent-ng-c942779932="" class="loading-history-spinner-container ng-star-inserted">
                        <mat-progress-spinner _ngcontent-ng-c942779932="" role="progressbar" tabindex="-1"
                            data-test-id="loading-history-spinner" mode="indeterminate" diameter="24"
                            aria-label="Loading conversation history"
                            class="mat-mdc-progress-spinner mdc-circular-progress mat-progress-spinner-reduced-motion mat-primary mdc-circular-progress--indeterminate"
                            aria-valuemin="0" aria-valuemax="100"
                            style="width: 24px; height: 24px; --mat-progress-spinner-size: 24px; --mat-progress-spinner-active-indicator-width: 24px;">
                            <div aria-hidden="true" class="mdc-circular-progress__determinate-container"><svg
                                    xmlns="http://www.w3.org/2000/svg" focusable="false"
                                    class="mdc-circular-progress__determinate-circle-graphic" viewBox="0 0 16.4 16.4">
                                    <circle cx="50%" cy="50%" class="mdc-circular-progress__determinate-circle"
                                        style="stroke-dasharray: 43.9823px; stroke-width: 10%;" r="7"></circle>
                                </svg></div>
                            <div aria-hidden="true" class="mdc-circular-progress__indeterminate-container">
                                <div class="mdc-circular-progress__spinner-layer">
                                    <div
                                        class="mdc-circular-progress__circle-clipper mdc-circular-progress__circle-left">
                                        <svg xmlns="http://www.w3.org/2000/svg" focusable="false"
                                            class="mdc-circular-progress__indeterminate-circle-graphic ng-star-inserted"
                                            viewBox="0 0 16.4 16.4">
                                            <circle cx="50%" cy="50%"
                                                style="stroke-dasharray: 43.9823px; stroke-dashoffset: 21.9911px; stroke-width: 10%;"
                                                r="7"></circle>
                                        </svg>
                                    </div>
                                    <div class="mdc-circular-progress__gap-patch"><svg
                                            xmlns="http://www.w3.org/2000/svg" focusable="false"
                                            class="mdc-circular-progress__indeterminate-circle-graphic ng-star-inserted"
                                            viewBox="0 0 16.4 16.4">
                                            <circle cx="50%" cy="50%"
                                                style="stroke-dasharray: 43.9823px; stroke-dashoffset: 21.9911px; stroke-width: 10%;"
                                                r="7"></circle>
                                        </svg></div>
                                    <div
                                        class="mdc-circular-progress__circle-clipper mdc-circular-progress__circle-right">
                                        <svg xmlns="http://www.w3.org/2000/svg" focusable="false"
                                            class="mdc-circular-progress__indeterminate-circle-graphic ng-star-inserted"
                                            viewBox="0 0 16.4 16.4">
                                            <circle cx="50%" cy="50%"
                                                style="stroke-dasharray: 43.9823px; stroke-dashoffset: 21.9911px; stroke-width: 10%;"
                                                r="7"></circle>
                                        </svg>
                                    </div>
                                </div>
                            </div>
                        </mat-progress-spinner>
                    </div>
                </div>
            </div>
        </div>
    </div>
</expandable-section>
<div _ngcontent-ng-c2343527451="" class="section-divider ng-star-inserted" style=""></div>
</div>`,

    MOBILE_SHIMMED_SIDEBAR: `
    <div class="glh-cleanup-sidebar">
<expandable-section id="glh-sidebar-shim" _ngcontent-ng-c3024120235="" storagekey="chats" data-test-id="chats-expandable-section"
    _nghost-ng-c731761328="" class="glh-element ng-star-inserted expanded">
    <button id="glh-expand-button" _ngcontent-ng-c731761328=""
        data-test-id="expandable-section-toggle" class="expandable-section-header" aria-expanded="true"
        aria-controls="sidenav-section-content-chats" aria-label="Toggle Local History">
    <span _ngcontent-ng-c731761328="" class="expandable-section-title gds-body-l">Local History</span>
    <gem-icon _ngcontent-ng-c731761328="" data-test-id="expandable-section-toggle-icon" class="toggle-icon" _nghost-ng-c2750365986="">
    <mat-icon id="glh-expand-icon" _ngcontent-ng-c2750365986="" role="img"
                class="mat-icon notranslate lm-icon-l mat-icon-no-color ng-star-inserted lumi-symbols mat-ligature-font"
                aria-hidden="true" data-mat-icon-type="font" data-mat-icon-name="keyboard_arrow_down"
                data-mat-icon-namespace="lumi-symbols" fonticon="keyboard_arrow_down"></mat-icon>
    </gem-icon>
    </button>
    <div _ngcontent-ng-c731761328="" data-test-id="expandable-section-content" class="expandable-section-content"
        id="sidenav-section-content-chats">
        <div _ngcontent-ng-c731761328="" class="expandable-section-content-inner">
            <div _ngcontent-ng-c3024120235="" class="chat-history mobile ng-star-inserted">
                <div _ngcontent-ng-c3024120235="" class="chat-history-list ng-star-inserted">
                    <conversations-list _ngcontent-ng-c3024120235="" data-test-id="all-conversations"
                        class="sidenav-style-updates ng-tns-c2695691369-8 ia-redesign mobile side-nav-style-updates enable-sidenav-v2 lr26 ng-star-inserted"
                        _nghost-ng-c2695691369="">
                        <mat-nav-list id="glh-item-list" _ngcontent-ng-c2695691369="" role="navigation"
                            gem-sidenav-list=""
                            class="glh-item-list mat-mdc-nav-list mat-mdc-list-base mdc-list gds-sidenav-list ng-tns-c2695691369-8 ng-star-inserted"
                            aria-disabled="false">
                        </mat-nav-list>
                    </conversations-list>
                    <div _ngcontent-ng-c3024120235="" class="loading-history-spinner-container ng-star-inserted">
                        <mat-progress-spinner _ngcontent-ng-c3024120235="" role="progressbar" tabindex="-1"
                            diameter="24" mode="indeterminate" aria-label="Loading conversation history"
                            data-test-id="loading-history-spinner"
                            class="mat-mdc-progress-spinner mdc-circular-progress mat-progress-spinner-reduced-motion mat-primary mdc-circular-progress--indeterminate"
                            aria-valuemin="0" aria-valuemax="100"
                            style="width: 24px; height: 24px; --mat-progress-spinner-size: 24px; --mat-progress-spinner-active-indicator-width: 24px;">
                            <div aria-hidden="true" class="mdc-circular-progress__determinate-container"><svg
                                    xmlns="http://www.w3.org/2000/svg" focusable="false"
                                    class="mdc-circular-progress__determinate-circle-graphic" viewBox="0 0 16.4 16.4">
                                    <circle cx="50%" cy="50%" class="mdc-circular-progress__determinate-circle"
                                        style="stroke-dasharray: 43.9823px; stroke-width: 10%;" r="7"></circle>
                                </svg></div>
                            <div aria-hidden="true" class="mdc-circular-progress__indeterminate-container">
                                <div class="mdc-circular-progress__spinner-layer">
                                    <div
                                        class="mdc-circular-progress__circle-clipper mdc-circular-progress__circle-left">
                                        <svg xmlns="http://www.w3.org/2000/svg" focusable="false"
                                            class="mdc-circular-progress__indeterminate-circle-graphic ng-star-inserted"
                                            viewBox="0 0 16.4 16.4">
                                            <circle cx="50%" cy="50%"
                                                style="stroke-dasharray: 43.9823px; stroke-dashoffset: 21.9911px; stroke-width: 10%;"
                                                r="7"></circle>
                                        </svg>
                                    </div>
                                    <div class="mdc-circular-progress__gap-patch"><svg
                                            xmlns="http://www.w3.org/2000/svg" focusable="false"
                                            class="mdc-circular-progress__indeterminate-circle-graphic ng-star-inserted"
                                            viewBox="0 0 16.4 16.4">
                                            <circle cx="50%" cy="50%"
                                                style="stroke-dasharray: 43.9823px; stroke-dashoffset: 21.9911px; stroke-width: 10%;"
                                                r="7"></circle>
                                        </svg></div>
                                    <div
                                        class="mdc-circular-progress__circle-clipper mdc-circular-progress__circle-right">
                                        <svg xmlns="http://www.w3.org/2000/svg" focusable="false"
                                            class="mdc-circular-progress__indeterminate-circle-graphic ng-star-inserted"
                                            viewBox="0 0 16.4 16.4">
                                            <circle cx="50%" cy="50%"
                                                style="stroke-dasharray: 43.9823px; stroke-dashoffset: 21.9911px; stroke-width: 10%;"
                                                r="7"></circle>
                                        </svg>
                                    </div>
                                </div>
                            </div>
                        </mat-progress-spinner>
                    </div>
                </div>
            </div>
        </div>
    </div>
</expandable-section>
<div _ngcontent-ng-c2343527451="" class="section-divider ng-star-inserted" style=""></div>
</div>`,

    ITEM: `
<gem-nav-list-item _ngcontent-ng-c3836186471="" data-test-id="conversation" _nghost-ng-c1004263765=""
    class="glh-item ng-tns-c3836186471-25 has-hovered-trailing-content ng-star-inserted">
    <a _ngcontent-ng-c1004263765=""
        mat-list-item="" theme="lm" gemtooltipposition="right"
        class="mat-mdc-list-item mdc-list-item mat-mdc-tooltip-trigger gem-nav-list-item gmat-override mat-mdc-list-item-interactive mdc-list-item--with-leading-icon mdc-list-item--with-trailing-meta mat-mdc-list-item-both-leading-and-trailing _mat-animation-noopable lm-enabled mat-mdc-list-item-single-line mdc-list-item--with-one-line ng-star-inserted"
        aria-label="<Chat_Title_Goes_Here>" tabindex="0"
        aria-disabled="false" aria-current="page">
        <div _ngcontent-ng-c1004263765="" matlistitemicon=""
            class="mat-mdc-list-item-icon leading-icon-container removed mdc-list-item__start"></div>
        <span class="mdc-list-item__content">
            <span class="mat-mdc-list-item-unscoped-content mdc-list-item__primary-text">
                <span _ngcontent-ng-c1004263765="" class="label-and-badge ng-star-inserted">
                    <span _ngcontent-ng-c1004263765="" class="glh-item-title  title-text gds-body-s"></span>
                </span>
            </span>
        </span>
        <div _ngcontent-ng-c1004263765="" matlistitemmeta=""
            class="mat-mdc-list-item-meta mdc-list-item__end trailing-content gmat-override"></div>
        <div class="mat-focus-indicator"></div>
    </a>
    <div _ngcontent-ng-c1004263765="" class="hovered-trailing-content ng-star-inserted">
        <gem-icon-button
            _ngcontent-ng-c3836186471="" type="onSurface" theme="lm" data-test-id="actions-menu-button"
            class="mat-mdc-menu-trigger gem-conversation-actions-menu-button gem-button gem-button-badge-size-small gem-button-size-xsmall gem-button-type-on-surface lm-enabled"
            _nghost-ng-c1487935219="" aria-haspopup="menu" aria-expanded="false">
            <button _ngcontent-ng-c1487935219=""
                maticonbutton="" matbadgeposition="after"
                class="glh-item-button mdc-icon-button mat-mdc-icon-button mat-mdc-button-base mat-badge mat-unthemed _mat-animation-noopable mat-badge-overlap mat-badge-above mat-badge-after mat-badge-small mat-badge-hidden ng-star-inserted"
                mat-ripple-loader-uninitialized="" mat-ripple-loader-class-name="mat-mdc-button-ripple"
                mat-ripple-loader-centered="" aria-label="More options for <Chat_Title_Goes_Here>">
                <span class="mat-mdc-button-persistent-ripple mdc-icon-button__ripple"></span>
                <gem-icon _ngcontent-ng-c1487935219="" _nghost-ng-c206654976="">
                    <mat-icon _ngcontent-ng-c206654976="" role="img"
                        class="mat-icon notranslate lm-icon-m lumi-symbols mat-ligature-font mat-icon-no-color ng-star-inserted"
                        aria-hidden="true" data-mat-icon-type="font" data-mat-icon-name="more_vert"
                        data-mat-icon-namespace="lumi-symbols" fonticon="more_vert"></mat-icon>
                </gem-icon>
                <span class="mat-focus-indicator"></span>
                <span class="mat-mdc-button-touch-target"></span>
            </button>
        </gem-icon-button>
    </div>
</gem-nav-list-item>`,

    MOBILE_ITEM: `
<gem-nav-list-item _ngcontent-ng-c2695691369="" data-test-id="conversation" _nghost-ng-c1750964080=""
    class="glh-item ng-tns-c2695691369-8 is-mobile ng-star-inserted has-hovered-trailing-content">
    <a _ngcontent-ng-c1750964080=""
        mat-list-item="" theme="lm" gemtooltipposition="right"
        class="mat-mdc-list-item mdc-list-item mat-mdc-tooltip-trigger gem-nav-list-item gmat-override mat-mdc-list-item-interactive mdc-list-item--with-leading-icon mdc-list-item--with-trailing-meta mat-mdc-list-item-both-leading-and-trailing _mat-animation-noopable mat-mdc-tooltip-disabled lm-enabled mat-mdc-list-item-single-line mdc-list-item--with-one-line ng-star-inserted"
        aria-label="<Chat_Title_Goes_Here>" tabindex="0" aria-disabled="false">
        <div _ngcontent-ng-c1750964080="" matlistitemicon=""
            class="mat-mdc-list-item-icon leading-icon-container removed mdc-list-item__start"></div>
        <span class="mdc-list-item__content"><span
            class="mat-mdc-list-item-unscoped-content mdc-list-item__primary-text"><span
                _ngcontent-ng-c1750964080="" class="label-and-badge ng-star-inserted"><span
                    _ngcontent-ng-c1750964080="" class="glh-item-title title-text gds-body-l"></span></span></span></span>
        <div _ngcontent-ng-c1750964080="" matlistitemmeta=""
            class="mat-mdc-list-item-meta mdc-list-item__end trailing-content gmat-override"></div>
        <div class="mat-focus-indicator"></div>
    </a>
    <div _ngcontent-ng-c1750964080="" class="hovered-trailing-content visible ng-star-inserted">
        <gem-icon-button _ngcontent-ng-c2695691369="" tabindex="-1" theme="lm" type="onSurface" data-test-id="actions-menu-button"
            class="mat-mdc-menu-trigger gem-conversation-actions-menu-button gem-button gem-button-badge-size-small gem-button-size-small gem-button-type-on-surface lm-enabled is-mobile"
            _nghost-ng-c3144634625="" aria-haspopup="menu" aria-expanded="false">
            <button _ngcontent-ng-c3144634625="" maticonbutton="" matbadgeposition="after"
                class="glh-item-button mdc-icon-button mat-mdc-icon-button mat-mdc-button-base mat-badge mat-unthemed _mat-animation-noopable mat-badge-overlap mat-badge-above mat-badge-after mat-badge-small mat-badge-hidden ng-star-inserted"
                mat-ripple-loader-uninitialized="" mat-ripple-loader-class-name="mat-mdc-button-ripple"
                mat-ripple-loader-centered="" aria-label="More options for <Chat_Title_Goes_Here>">
                <span class="mat-mdc-button-persistent-ripple mdc-icon-button__ripple"></span>
                <gem-icon _ngcontent-ng-c3144634625="" _nghost-ng-c2750365986="">
                    <mat-icon _ngcontent-ng-c2750365986="" role="img"
                        class="mat-icon notranslate lm-icon-xl lumi-symbols mat-ligature-font mat-icon-no-color ng-star-inserted"
                        aria-hidden="true" data-mat-icon-type="font" data-mat-icon-name="more_vert"
                        data-mat-icon-namespace="lumi-symbols" fonticon="more_vert"></mat-icon>
                </gem-icon>
                <span class="mat-focus-indicator"></span>
                <span class="mat-mdc-button-touch-target"></span>
            </button>
        </gem-icon-button>
    </div>
</gem-nav-list-item>`,

    NOTEBOOK_SHIM: `
    <div class="glh-cleanup-sidebar">
<expandable-section id="glh-notebook-shim" _ngcontent-ng-c942779932="" data-test-id="chats-expandable-section" storagekey="notebooks"
    _nghost-ng-c3635736960="" class="glh-element expanded ng-star-inserted">
    <button id="glh-notebook-expand-button" _ngcontent-ng-c3635736960=""
        data-test-id="expandable-section-toggle" class="expandable-section-header" aria-expanded="true"
        aria-controls="sidenav-section-content-notebooks" aria-label="Toggle Local Notebooks">
    <span _ngcontent-ng-c3635736960="" class="expandable-section-title gds-body-s">Local Notebooks</span>
    <gem-icon _ngcontent-ng-c3635736960=""
            class="toggle-icon" _nghost-ng-c206654976="">
    <mat-icon id="glh-notebook-expand-icon" _ngcontent-ng-c206654976="" role="img"
                class="mat-icon notranslate lm-icon-s mat-icon-no-color ng-star-inserted lumi-symbols mat-ligature-font"
                aria-hidden="true" data-mat-icon-type="font" data-mat-icon-name="keyboard_arrow_down"
                data-mat-icon-namespace="lumi-symbols" fonticon="keyboard_arrow_down">
    </mat-icon>
    </gem-icon>
    </button>
    <div _ngcontent-ng-c3635736960="" data-test-id="expandable-section-content" class="expandable-section-content"
        id="sidenav-section-content-notebooks">
        <div _ngcontent-ng-c3635736960="" class="expandable-section-content-inner">
            <div _ngcontent-ng-c942779932="" class="chat-history ng-star-inserted">
                <div _ngcontent-ng-c942779932="" class="chat-history-list ng-star-inserted">
    <conversations-list _ngcontent-ng-c942779932="" data-test-id="all-conversations" class="sidenav-style-updates ng-tns-c3836186471-25 ia-redesign side-nav-style-updates enable-sidenav-v2 lr26 ng-star-inserted" _nghost-ng-c3836186471="">
    <mat-nav-list id="glh-notebook-item-list" _ngcontent-ng-c3836186471="" role="navigation" gem-sidenav-list="" class="glh-item-list mat-mdc-nav-list mat-mdc-list-base mdc-list gds-sidenav-list ng-tns-c3836186471-25 ng-star-inserted" aria-disabled="false">
    </mat-nav-list>
    </conversations-list>
                </div>
            </div>
        </div>
    </div>
</expandable-section>
<div _ngcontent-ng-c2343527451="" class="section-divider ng-star-inserted" style=""></div>
    </div>`,

    MOBILE_NOTEBOOK_SHIM: `
    <div class="glh-cleanup-sidebar">
<expandable-section id="glh-notebook-shim" _ngcontent-ng-c3024120235="" data-test-id="chats-expandable-section" storagekey="notebooks"
    _nghost-ng-c731761328="" class="glh-element expanded ng-star-inserted">
    <button id="glh-notebook-expand-button" _ngcontent-ng-c731761328=""
        data-test-id="expandable-section-toggle" class="expandable-section-header" aria-expanded="true"
        aria-controls="sidenav-section-content-notebooks" aria-label="Toggle Local Notebooks">
    <span _ngcontent-ng-c731761328="" class="expandable-section-title gds-body-l">Local Notebooks</span>
    <gem-icon _ngcontent-ng-c731761328="" data-test-id="expandable-section-toggle-icon" class="toggle-icon" _nghost-ng-c2750365986="">
    <mat-icon id="glh-notebook-expand-icon" _ngcontent-ng-c2750365986="" role="img"
                class="mat-icon notranslate lm-icon-l mat-icon-no-color ng-star-inserted lumi-symbols mat-ligature-font"
                aria-hidden="true" data-mat-icon-type="font" data-mat-icon-name="keyboard_arrow_down"
                data-mat-icon-namespace="lumi-symbols" fonticon="keyboard_arrow_down">
    </mat-icon>
    </gem-icon>
    </button>
    <div _ngcontent-ng-c731761328="" data-test-id="expandable-section-content" class="expandable-section-content"
        id="sidenav-section-content-notebooks">
        <div _ngcontent-ng-c731761328="" class="expandable-section-content-inner">
            <div _ngcontent-ng-c3024120235="" class="chat-history mobile ng-star-inserted">
                <div _ngcontent-ng-c3024120235="" class="chat-history-list ng-star-inserted">
    <conversations-list _ngcontent-ng-c3024120235="" data-test-id="all-conversations" class="sidenav-style-updates ng-tns-c2695691369-8 ia-redesign mobile side-nav-style-updates enable-sidenav-v2 lr26 ng-star-inserted" _nghost-ng-c2695691369="">
    <mat-nav-list id="glh-notebook-item-list" _ngcontent-ng-c2695691369="" role="navigation" gem-sidenav-list="" class="glh-item-list mat-mdc-nav-list mat-mdc-list-base mdc-list gds-sidenav-list ng-tns-c2695691369-8 ng-star-inserted" aria-disabled="false">
    </mat-nav-list>
    </conversations-list>
                </div>
            </div>
        </div>
    </div>
</expandable-section>
<div _ngcontent-ng-c2343527451="" class="section-divider ng-star-inserted" style=""></div>
    </div>`,

    NOTEBOOK_ITEM: `
<gem-nav-list-item _ngcontent-ng-c3836186471="" data-test-id="conversation" _nghost-ng-c1004263765=""
    class="glh-item ng-tns-c3836186471-25 has-hovered-trailing-content ng-star-inserted" data-glh-is-notebook="true">
    <a _ngcontent-ng-c1004263765=""
        mat-list-item="" theme="lm" gemtooltipposition="right"
        class="mat-mdc-list-item mdc-list-item mat-mdc-tooltip-trigger gem-nav-list-item gmat-override mat-mdc-list-item-interactive mdc-list-item--with-leading-icon mdc-list-item--with-trailing-meta mat-mdc-list-item-both-leading-and-trailing _mat-animation-noopable lm-enabled mat-mdc-list-item-single-line mdc-list-item--with-one-line ng-star-inserted"
        aria-label="<Chat_Title_Goes_Here>" tabindex="0"
        aria-disabled="false" aria-current="page">
        <div _ngcontent-ng-c2779179397="" matlistitemicon="" class="mat-mdc-list-item-icon leading-icon-container mdc-list-item__start">
            <gem-icon _ngcontent-ng-c2779179397="" class="gem-nav-list-item-icon ng-star-inserted" _nghost-ng-c912528062="">
                <mat-icon _ngcontent-ng-c912528062="" role="img" class="mat-icon notranslate lm-icon-m lumi-symbols mat-ligature-font mat-icon-no-color ng-star-inserted" aria-hidden="true" data-mat-icon-type="font" data-mat-icon-name="notebook" data-mat-icon-namespace="lumi-symbols" fonticon="notebook"></mat-icon>
            </gem-icon>
        </div>
        <span class="mdc-list-item__content">
            <span class="mat-mdc-list-item-unscoped-content mdc-list-item__primary-text">
                <span _ngcontent-ng-c1004263765="" class="label-and-badge ng-star-inserted">
                    <span _ngcontent-ng-c1004263765="" class="glh-item-title  title-text gds-body-s"></span>
                </span>
            </span>
        </span>
        <div _ngcontent-ng-c1004263765="" matlistitemmeta=""
            class="mat-mdc-list-item-meta mdc-list-item__end trailing-content gmat-override"></div>
        <div class="mat-focus-indicator"></div>
    </a>
    <div _ngcontent-ng-c1004263765="" class="hovered-trailing-content ng-star-inserted">
        <gem-icon-button
            _ngcontent-ng-c3836186471="" type="onSurface" theme="lm" data-test-id="actions-menu-button"
            class="mat-mdc-menu-trigger gem-conversation-actions-menu-button gem-button gem-button-badge-size-small gem-button-size-xsmall gem-button-type-on-surface lm-enabled"
            _nghost-ng-c1487935219="" aria-haspopup="menu" aria-expanded="false">
            <button _ngcontent-ng-c1487935219=""
                maticonbutton="" matbadgeposition="after"
                class="glh-item-button mdc-icon-button mat-mdc-icon-button mat-mdc-button-base mat-badge mat-unthemed _mat-animation-noopable mat-badge-overlap mat-badge-above mat-badge-after mat-badge-small mat-badge-hidden ng-star-inserted"
                mat-ripple-loader-uninitialized="" mat-ripple-loader-class-name="mat-mdc-button-ripple"
                mat-ripple-loader-centered="" aria-label="More options for <Chat_Title_Goes_Here>">
                <span class="mat-mdc-button-persistent-ripple mdc-icon-button__ripple"></span>
                <gem-icon _ngcontent-ng-c1487935219="" _nghost-ng-c206654976="">
                    <mat-icon _ngcontent-ng-c206654976="" role="img"
                        class="mat-icon notranslate lm-icon-m lumi-symbols mat-ligature-font mat-icon-no-color ng-star-inserted"
                        aria-hidden="true" data-mat-icon-type="font" data-mat-icon-name="more_vert"
                        data-mat-icon-namespace="lumi-symbols" fonticon="more_vert"></mat-icon>
                </gem-icon>
                <span class="mat-focus-indicator"></span>
                <span class="mat-mdc-button-touch-target"></span>
            </button>
        </gem-icon-button>
    </div>
</gem-nav-list-item>`,

    MOBILE_NOTEBOOK_ITEM: `
<gem-nav-list-item _ngcontent-ng-c2695691369="" data-test-id="conversation" _nghost-ng-c1750964080=""
    class="glh-item ng-tns-c2695691369-8 is-mobile has-hovered-trailing-content ng-star-inserted" data-glh-is-notebook="true">
    <a _ngcontent-ng-c1750964080=""
        mat-list-item="" theme="lm" gemtooltipposition="right"
        class="mat-mdc-list-item mdc-list-item mat-mdc-tooltip-trigger gem-nav-list-item gmat-override mat-mdc-list-item-interactive mdc-list-item--with-leading-icon mdc-list-item--with-trailing-meta mat-mdc-list-item-both-leading-and-trailing _mat-animation-noopable mat-mdc-tooltip-disabled lm-enabled mat-mdc-list-item-single-line mdc-list-item--with-one-line ng-star-inserted"
        aria-label="<Chat_Title_Goes_Here>" tabindex="0"
        aria-disabled="false" aria-current="page">
        <div _ngcontent-ng-c2779179397="" matlistitemicon="" class="mat-mdc-list-item-icon leading-icon-container mdc-list-item__start">
            <gem-icon _ngcontent-ng-c2779179397="" class="gem-nav-list-item-icon ng-star-inserted" _nghost-ng-c912528062="">
                <mat-icon _ngcontent-ng-c912528062="" role="img" class="mat-icon notranslate lm-icon-xl lumi-symbols mat-ligature-font mat-icon-no-color ng-star-inserted" aria-hidden="true" data-mat-icon-type="font" data-mat-icon-name="notebook" data-mat-icon-namespace="lumi-symbols" fonticon="notebook"></mat-icon>
            </gem-icon>
        </div>
        <span class="mdc-list-item__content">
            <span class="mat-mdc-list-item-unscoped-content mdc-list-item__primary-text">
                <span _ngcontent-ng-c1750964080="" class="label-and-badge ng-star-inserted">
                    <span _ngcontent-ng-c1750964080="" class="glh-item-title title-text gds-body-l"></span>
                </span>
            </span>
        </span>
        <div _ngcontent-ng-c1750964080="" matlistitemmeta=""
            class="mat-mdc-list-item-meta mdc-list-item__end trailing-content gmat-override"></div>
        <div class="mat-focus-indicator"></div>
    </a>
    <div _ngcontent-ng-c1750964080="" class="hovered-trailing-content visible ng-star-inserted">
        <gem-icon-button
            _ngcontent-ng-c2695691369="" type="onSurface" theme="lm" data-test-id="actions-menu-button"
            class="mat-mdc-menu-trigger gem-conversation-actions-menu-button gem-button gem-button-badge-size-small gem-button-size-small gem-button-type-on-surface lm-enabled is-mobile"
            _nghost-ng-c3144634625="" aria-haspopup="menu" aria-expanded="false">
            <button _ngcontent-ng-c3144634625=""
                maticonbutton="" matbadgeposition="after"
                class="glh-item-button mdc-icon-button mat-mdc-icon-button mat-mdc-button-base mat-badge mat-unthemed _mat-animation-noopable mat-badge-overlap mat-badge-above mat-badge-after mat-badge-small mat-badge-hidden ng-star-inserted"
                mat-ripple-loader-uninitialized="" mat-ripple-loader-class-name="mat-mdc-button-ripple"
                mat-ripple-loader-centered="" aria-label="More options for <Chat_Title_Goes_Here>">
                <span class="mat-mdc-button-persistent-ripple mdc-icon-button__ripple"></span>
                <gem-icon _ngcontent-ng-c3144634625="" _nghost-ng-c2750365986="">
                    <mat-icon _ngcontent-ng-c2750365986="" role="img"
                        class="mat-icon notranslate lm-icon-xl lumi-symbols mat-ligature-font mat-icon-no-color ng-star-inserted"
                        aria-hidden="true" data-mat-icon-type="font" data-mat-icon-name="more_vert"
                        data-mat-icon-namespace="lumi-symbols" fonticon="more_vert"></mat-icon>
                </gem-icon>
                <span class="mat-focus-indicator"></span>
                <span class="mat-mdc-button-touch-target"></span>
            </button>
        </gem-icon-button>
    </div>
</gem-nav-list-item>`,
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
                            <mat-icon role="img" class="mat-icon notranslate gds-icon-l google-symbols mat-ligature-font"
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
                            <mat-icon role="img" class="mat-icon notranslate gds-icon-l google-symbols mat-ligature-font"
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
                            <mat-icon role="img" class="mat-icon notranslate gds-icon-l google-symbols mat-ligature-font"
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
                            <mat-icon role="img" class="mat-icon notranslate gds-icon-l google-symbols mat-ligature-font"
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
                                class="glh-confirm-btn mdc-button mat-mdc-button-base mat-mdc-button mat-primary _mat-animation-noopable ng-star-inserted"
                                mat-ripple-loader-uninitialized="" mat-ripple-loader-class-name="mat-mdc-button-ripple"
                                ><span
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
                                mat-ripple-loader-disabled=""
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

// TODO @priority(medium): gemini replaced the search result and search recent items.
// I need to rescrape them. Everything works still, but my templates are just slightly old UI.

export const Search = {
    // <========= MOST RECENT CHATS (placeholder results) =======================================>
    // The only child element inside <search-zero-state> when activity OFF
    NO_RECENT_CONVERSATIONS: `
<div _ngcontent-ng-c3721346340="" class="no-recent-conversations gds-body-m ng-star-inserted">No recent threads.</div>`,

    // catchall for no results
    NO_RESULTS: `
<div _ngcontent-ng-c2424161555="" role="status" class="no-results gds-body-m ng-star-inserted"
style="">
    <span _ngcontent-ng-c2424161555="" class="ng-star-inserted">No results found</span>
</div>`,

    // "Recent" title (shown on no input with activity ON)
    RECENT_CONVERSATIONS_HEADING: `
<h3 _ngcontent-ng-c3721346340="" id="recent-conversations-heading" class="recent-conversations-header gds-title-m ng-star-inserted" style="">Recent</h3>`,

    // contains items
    RECENT_CONVERSATIONS_CONTAINER: `
<div _ngcontent-ng-c3721346340="" role="listbox" aria-labelledby="recent-conversations-heading" class="recent-conversations-container ng-star-inserted" style=""></div>`,

    // shows most recent chats
    RECENT_ITEM: `
<div _ngcontent-ng-c3721346340="" tabindex="0" role="option" class="conversation-container ng-star-inserted"
    >
    <div _ngcontent-ng-c3721346340="" class="left-content-container">
        <div _ngcontent-ng-c3721346340="" class="title gds-body-m"></div>
    </div>
    <div _ngcontent-ng-c3721346340="" class="right-content-container date gds-body-m"></div>
</div>`,

    // alignment (I think?)
    RECENT_BOTTOM_GUTTER: `
<div _ngcontent-ng-c3721346340="" class="bottom-gutter ng-star-inserted"></div>`,

    // <========= ACTUAL SEARCH RESULTS (after typing) ==========================================>
    // Follows this pattern: `${n} results for “${input}”`
    RESULT_HEADER: `
<h3 _ngcontent-ng-c2424161555="" class="search-results-message gds-title-m ng-star-inserted" style=""></h3>`,

    // Insert results into the <ul> in here
    RESULT_CONTAINER: `
<div _ngcontent-ng-c2424161555="" class="results-scroll-container ng-star-inserted"
    style="">
    <infinite-scroller _ngcontent-ng-c2424161555=""
        class="results-list" _nghost-ng-c2398426375="">
        <ul _ngcontent-ng-c2424161555="" role="list" class="search-results-list ng-star-inserted"></ul>
    </infinite-scroller>
</div>`,

    // Follows Pattern:
    // <Title_______Date>
    // <______Body______>
    //
    // insert title into ".title"
    // insert body into ".text"
    // insert date into ".date"
    RESULT_ITEM: `
<li _ngcontent-ng-c2424161555="" class="ng-star-inserted">
    <search-snippet _ngcontent-ng-c2424161555=""
        tabindex="0" _nghost-ng-c36748317="">
        <div _ngcontent-ng-c36748317="" role="button" tabindex="0"
            class="snippet-container ng-star-inserted"
            >
            <div _ngcontent-ng-c36748317="" class="snippet-content">
                <div _ngcontent-ng-c36748317="" class="result">
                    <div _ngcontent-ng-c36748317="" class="title gds-title-m"></div>
                    <div _ngcontent-ng-c36748317="" class="text gds-body-m"></div>
                </div>
                <div _ngcontent-ng-c36748317="" class="date gds-body-m"></div>
            </div>
        </div>
    </search-snippet>
</li>`,

    // last child of ".search-container" (should be deleted or hidden on no input, prob hidden)
    RESULT_CLEAR_BUTTON: `
<gem-icon-button _ngcontent-ng-c2520014453="" size="large" data-test-id="clear-button" arialabel="Clear search"
    _nghost-ng-c1487935219=""
    class="gem-button gem-button-badge-size-small gem-button-size-large gem-button-type-text-primary ng-star-inserted">
    <button
        _ngcontent-ng-c1487935219="" maticonbutton="" matbadgeposition="after"
        class="mdc-icon-button mat-mdc-icon-button mat-mdc-button-base mat-badge mat-unthemed _mat-animation-noopable mat-badge-overlap mat-badge-above mat-badge-after mat-badge-small mat-badge-hidden ng-star-inserted"
        mat-ripple-loader-class-name="mat-mdc-button-ripple" mat-ripple-loader-centered="" aria-label="Clear search"
        >
        <span class="mat-mdc-button-persistent-ripple mdc-icon-button__ripple"></span>
        <gem-icon _ngcontent-ng-c1487935219="" _nghost-ng-c206654976="">
            <mat-icon _ngcontent-ng-c206654976="" role="img"
                class="mat-icon notranslate gds-icon-xl google-symbols mat-ligature-font mat-icon-no-color ng-star-inserted"
                aria-hidden="true" data-mat-icon-type="font" data-mat-icon-name="close" data-mat-icon-namespace=""
                fonticon="close">
            </mat-icon>
        </gem-icon>
        <span class="mat-focus-indicator"></span>
        <span class="mat-mdc-button-touch-target"></span>
        <span class="mat-ripple mat-mdc-button-ripple"></span>
    </button>
</gem-icon-button>`,
};

export const Icons = {
    GLH_SVG: `
<svg version="1.1" id="Layer_1" xmlns="http://www.w3.org/2000/svg"
    xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512.001 512.001" xml:space="preserve"
    height="20" width="20" class="glh-logo-icon">
    <defs>
        <!-- Shield outline clipping mask to keep the 4 quadrant segments within borders -->
        <mask id="shieldMask">
            <path fill="#FFFFFF" d="M255.997,10.768
                C190.62,49.372,122.234,78.586,48.452,98.8v110.042c0,206.456,178.555,292.387,207.545,292.387
                c28.994,0,207.554-85.931,207.554-292.387V98.8C393.962,79.732,321.16,49.242,255.997,10.768z" />
        </mask>
    </defs>

    <!-- 1. The 4-Segmented Quadrant Base (Divided meeting perfectly in the middle) -->
    <g mask="url(#shieldMask)">
        <!-- Top-Left: Soft Sky Blue -->
        <rect x="0" y="0" width="256" height="256" fill="#4F86DE" />

        <!-- Top-Right: Pure Royal Blue -->
        <rect x="256" y="0" width="256" height="256" fill="#2563EB" />

        <!-- Bottom-Left: Glowing Mid Blue -->
        <rect x="0" y="256" width="256" height="256" fill="#4F86DE" />

        <!-- Bottom-Right: Medium Indigo/Violet Blue -->
        <rect x="256" y="256" width="256" height="256" fill="#2563EB" />
    </g>

    <!-- 2. The solid white outer border outline with a 1px (2.5px scale) sharp black border outline -->
    <path fill="#FFFFFF" stroke="#000000" stroke-width="2.5" stroke-linejoin="round" d="M466.395,88.411
        C395.95,69.109,325.091,39.054,261.478,1.496c-3.379-1.995-7.572-1.995-10.95,0
        C185.08,40.133,118.05,68.562,45.605,88.411c-4.68,1.281-7.924,5.535-7.924,10.388v110.046
        c0,113.323,52.279,188.335,96.137,231.306c47.216,46.265,102.216,71.85,122.185,71.85c19.967,0,74.967-25.585,122.183-71.85
        c43.857-42.97,96.133-117.983,96.133-231.306V98.798C474.319,93.946,471.075,89.692,466.395,88.411z M452.779,208.844
        c0,105.843-48.761,175.838-89.669,215.92c-46.431,45.495-96.074,65.695-107.107,65.695c-11.033,0-60.679-20.2-107.111-65.695
        c-40.907-40.083-89.67-110.077-89.67-215.92V106.974C128.5,87.304,193.018,59.853,256.005,23.25
        c61.414,35.632,129.151,64.448,196.774,83.72V208.844z" />

    <!-- 3. Giant Dual-Tone Gemini Sparkle centered perfectly in the middle of the shield (Split vertically) -->
    <!-- Left Side: Pure Bright White -->
    <path fill="#FFFFFF" d="M 256,151 Q 256,256 151,256 Q 256,256 256,361 Z" />

    <!-- Right Side: Shaded Silver White -->
    <path fill="#E2E8F0" d="M 256,151 Q 256,256 361,256 Q 256,256 256,361 Z" />
</svg>`,
};
