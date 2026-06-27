/* viewStyles.js */
import * as Find from "content/dom/finder.js";
import * as Selectors from "content/core/selectors.js";
import * as Templates from "content/core/templates.js";
import * as Utils from "content/core/utils.js";
import { Logger } from "content/core/logger.js";

/**
 * Toggles a CSS class that prevents flicker when switching
 * between the non‑app and app views (mobile & desktop).
 *
 * @param {boolean} hide – `true` to hide (add the class), `false` to show.
 */
export function toggleViewFlicker(hide) {
    const target =
        document.querySelector(
            Selectors.Gemini.CHAT_STAGE_ABOVE_WINDOW_DESKTOP,
        ) || // desktop
        document.querySelector(Selectors.Gemini.CHAT_STAGE_ABOVE_WINDOW_MOBILE); // mobile

    if (target) {
        target.classList.toggle("glh-flicker-hidden", hide);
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
     * Fresh chats are not getting default gemini bg-color styles.
     * That is ok. Its not our problem. Chats and sidebar are 1:1.
     */

    if (!style) {
        style = document.createElement("style");
        style.id = "archiveStyle";
        style.classList.add("glh-element"); // used for cleanup on activity OFF -> ON
        document.head.appendChild(style);
    }

    style.textContent = cssText;
}

/**
 * Clears the archive style block.
 * @returns {void}
 */
export function removeArchiveStyles() {
    const styles = document.querySelectorAll("#archiveStyle");
    // dupe guard (idk why it's happening, but we need this)
    if (styles.length) {
        styles.forEach((s) => (s.textContent = ""));
    }
}

/**
 * Renders the archive view.
 * Injects styles, stamps the turn HTML, hides the live view,
 * and reveals the archive after layout has been calculated.
 * @param {HTMLElement} liveView
 * @param {HTMLElement} archiveView
 * @param {HTMLElement} archiveScroller
 * @param {string} turnHtml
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

    // 3 rAFs is the magic number to reduce jank
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);

    // Reveal, now that layout has been calculated
    archiveView.style.visibility = "";
    archiveView.style.pointerEvents = "";

    await new Promise(requestAnimationFrame);

    archiveScroller.scrollTo({
        top: archiveScroller.scrollHeight,
        behavior: "smooth",
    });
}

/**
 * Shows the live view and hides the archive view.
 * @param {HTMLElement} liveView
 * @param {HTMLElement} archiveView
 * @returns {void}
 */
export function showLiveView(liveView, archiveView) {
    // TODO: this should also scrollTo(), just like #archiveView
    archiveView.style.display = "none";
    liveView.style.display = "contents";
}

/**
 * Toggles the visibility of the Gemini input container.
 * @param {boolean} show
 * @returns {void}
 */
export function toggleInputArea(show) {
    const inputContainer = document.querySelector(
        Selectors.Gemini.INPUT_CONTAINER,
    );
    const inputGradient = document.querySelector(
        Selectors.Gemini.INPUT_GRADIENT,
    );

    if (!inputContainer && !inputGradient) {
        Logger.Styles.WARN_NO_INPUT();
        return;
    }
    inputGradient?.classList.toggle("glh-hide-input-gradient", !show);
    inputContainer?.classList.toggle("glh-hidden", !show);
}

/**
 * Ensures the input area is visible (safe to call at any time).
 * @returns {void}
 */
export function showInputArea() {
    const inputContainer = document.querySelector(
        Selectors.Gemini.INPUT_CONTAINER,
    );
    inputContainer?.classList.remove("glh-hidden");
}

/**
 * Briefly injects the progress bar before a view switch, then removes it.
 * @returns {void}
 */
export function toggleLoadingBar() {
    const existingBarWrapper = document.querySelector(
        ".glh-progress-bar-wrapper",
    );
    if (existingBarWrapper) return;

    const barWrapper = Utils.createElementFromTemplate(
        Templates.Views.GLH_PROGRESS_BAR_WRAPPER,
    );

    const liveView = document.querySelector("#liveView");
    if (!liveView) {
        Logger.Styles.ERR_NO_LIVE_VIEW();
        return;
    }

    liveView.insertAdjacentElement("beforebegin", barWrapper);
    setTimeout(() => barWrapper.remove(), 400);
}

/**
 * Toggles the native "New chat" button's disabled/inert attributes.
 * @param {HTMLElement} btn - The New Chat anchor element.
 * @param {boolean} active - True to enable, false to disable/inert it.
 * @returns {void}
 */
export function toggleNewChatButton(btn, active) {
    if (active) {
        btn.removeAttribute("inert");
        btn.classList.remove("mdc-list-item--disabled");
        btn.setAttribute("tabindex", "0");
        btn.setAttribute("aria-disabled", "false");
    } else {
        btn.setAttribute("inert", "");
        btn.classList.add("mdc-list-item--disabled");
        btn.setAttribute("tabindex", "-1");
        btn.setAttribute("aria-disabled", "true");
    }
}

/**
 * TODO: this is flickering on archive -> /search -> archive
 * may be unavoidable.
 *
 * Returns whether the native "New chat" button is currently enabled.
 * @param {HTMLElement} btn
 * @returns {boolean}
 */
export function isNewChatButtonEnabled(btn) {
    return (
        !btn.hasAttribute("inert") &&
        btn.getAttribute("aria-disabled") !== "true" &&
        !btn.classList.contains("mdc-list-item--disabled")
    );
}
