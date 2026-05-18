/* viewStyles.js */
import * as Find from "content/dom/finder.js";
import * as Selectors from "content/core/selectors.js";
import * as Templates from "content/core/templates.js";
import * as Utils from "content/core/utils.js";

/**
 * Makes the main view not flicker when navigating from non-app -> app
 * @param {boolean} hide
 * @returns {void}
 */
export function toggleViewFlicker(hide) {
    const content = Find.chatSidenavContent();
    if (content) {
        content.classList.toggle("glh-flicker-hidden", hide);
    }
}

/**
 * Injects CSS into the document head for the archive view.
 * @param {string} cssText
 * @returns {void}
 */
export function injectArchiveStyles(cssText) {
    let style = document.querySelector("#archiveStyle");

    /* NOTE:
     * fresh chats are not getting default gemini bg-color styles..
     * That is ok. Its not my problem. Chats and sidebar are 1:1, that is all I can guarantee.
     */

    if (!style) {
        style = document.createElement("style");
        style.id = "archiveStyle";
        style.classList.add("glh-element"); // used for cleanup on activity OFF -> ON
        document.head.appendChild(style);
    }

    if (!cssText) {
        console.warn(
            "Gemini Local History: injectArchiveStyles called with empty text.",
        );
    }

    style.textContent = cssText;
}

/**
 * Clears the archive style block.
 * @returns {void}
 */
export function removeArchiveStyles() {
    const style = document.querySelector("#archiveStyle");
    if (style) {
        style.textContent = "";
    } else {
        // NOTE: this triggers when going from non-app route -> click liveView item
        // it's ok.
        console.warn(
            "Gemini Local History: removeArchiveStyles() called but #archiveStyle not found.",
        );
    }
}

/**
 * Renders the archive view.
 * Injects styles, stamps the turn HTML, hides the live view,
 * and reveals the archive after layout has been calculated.
 * @param {HTMLElement} liveView - needed for hiding liveView
 * @param {HTMLElement} archiveView - hide, inject, unhide
 * @param {HTMLElement} archiveScroller - needed for smooth scrolling
 * @param {string} turnHtml - rebuild DOM from turns
 * @returns {Promise<void>}
 */
export async function showArchiveView(
    liveView,
    archiveView,
    archiveScroller,
    turnHtml,
) {
    const template = document.createElement("template");
    template.innerHTML = turnHtml;

    // Let the DOM calculate layout while hidden
    archiveView.style.display = "block";
    archiveView.style.visibility = "hidden";
    archiveView.style.pointerEvents = "none";

    archiveScroller.scrollTop = 0;
    archiveScroller.replaceChildren(template.content);

    liveView.style.display = "none";
    toggleInputArea(false);

    // 3 rAFs seems to be the magic number to reduce the jank
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);

    // Reveal, now that layout has been calculated
    archiveView.style.visibility = "";
    archiveView.style.pointerEvents = "";

    await new Promise(requestAnimationFrame); // idk why there is a rAF here...

    archiveScroller.scrollTo({
        top: archiveScroller.scrollHeight,
        behavior: "smooth",
    });
}

/**
 * UI Helper: Shows the live view and hides the archive view.
 * @param {HTMLElement} liveView
 * @param {HTMLElement} archiveView
 * @returns {void}
 */
export function showLiveView(liveView, archiveView) {
    archiveView.style.display = "none";
    liveView.style.display = "contents";
}

/**
 * TODO: when I add the "Restore Chat" feature, I should use this as the format:
 *
 * The following is the recorded history of a previous conversation.
 *   <archived_chat>
 *       <turn role="user">
 *       <content>Can you write a script to scrape a DOM node?</content>
 *       </turn>
 *       <turn role="model">
 *       <content>Sure! Here is a vanilla JavaScript MutationObserver snippet...</content>
 *       </turn>
 *       <turn role="user">
 *       <content>Can you optimize that for performance?</content>
 *       </turn>
 *   </archived_chat>
 *
 *   -----------------------------------
 *   [Your cursor goes here]
 *
 * UI Helper: Toggles the visibility of the Gemini input container and all its children.
 * @param {boolean} show
 * @returns {void}
 */
export function toggleInputArea(show) {
    const inputContainer = document.querySelector(
        Selectors.Gemini.INPUT_CONTAINER,
    );

    if (!(inputContainer instanceof HTMLElement)) {
        console.warn(
            "Gemini Local History: Could not find input-container to toggle.",
        );
        return;
    }
    inputContainer.classList.toggle("glh-hidden", !show);
}

/**
 * @returns {void}
 */
export function unHideInputArea() {
    const inputContainer = document.querySelector(
        Selectors.Gemini.INPUT_CONTAINER,
    );
    if (inputContainer?.classList.contains("glh-hidden")) {
        inputContainer.classList.remove("glh-hidden");
    }
}

/**
 * @param {HTMLElement} liveView
 */
export function toggleLoadingBar(liveView) {
    const existingBarWrapper = document.querySelector(
        ".glh-progress-bar-wrapper",
    );

    if (!existingBarWrapper) {
        const barWrapper = Utils.createElementFromTemplate(
            Templates.Views.GLH_PROGRESS_BAR_WRAPPER,
        );

        liveView.insertAdjacentElement("beforebegin", barWrapper);
        setTimeout(() => {
            barWrapper.remove();
        }, 400);
    }
}
