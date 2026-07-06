/* utils.js */

/**
 * @param {HTMLElement} targetNode - The element to observe
 * @param {Object} options - Configuration and handlers
 * @param {onAddedHandler} [options.onAdded]
 * @param {onRemovedHandler} [options.onRemoved]
 * @param {onAttributeHandler} [options.onAttribute]
 * @param {string} [options.msg]
 * @param {MutationObserverInit} [options.config] - Standard MutationObserver options
 * @returns {function(): void}
 */
export function watchElement(
    targetNode,
    { onAdded = null, onRemoved = null, onAttribute = null, config = {} } = {},
) {
    if (!(targetNode instanceof HTMLElement)) {
        console.error("watchElement: targetNode must be an HTMLElement");
        return;
    }

    // Merge defaults with user-provided config
    const mutationConfig = {
        attributes: false,
        childList: false,
        subtree: false,
        ...config,
    };

    const observer = new MutationWatcher(targetNode, mutationConfig);

    observer.watch({
        onAdded: onAdded,
        onRemoved: onRemoved,
        onAttribute: onAttribute,
    });

    return () => observer.stop();
}

/**
 * Removes all elements from the DOM that have the given class name.
 * @param {string} className
 * @returns {void}
 */
export function removeElementsByClass(className) {
    document.querySelectorAll(`.${className}`).forEach((el) => el.remove());
}

/**
 * Polls until finderFn returns a truthy value, then resolves with that value.
 * If a signal is provided and aborts, clears the interval and resolves to null.
 *
 * @template T
 * @param {function(): T} finderFn - Logic to locate the target.
 * @param {number} [intervalMs=100] - Polling frequency.
 * @param {AbortSignal} [signal=null] - Optional signal to abort the polling.
 * @returns {Promise<T | null>}
 */
export function waitForElement(finderFn, intervalMs = 100, signal = null) {
    return new Promise((resolve) => {
        if (signal?.aborted) return resolve(null);

        // Check immediately on invocation to avoid unnecessary startup latency
        const initialResult = finderFn();
        if (initialResult) return resolve(initialResult);

        const interval = setInterval(() => {
            const result = finderFn();
            if (result) {
                clearInterval(interval);
                resolve(result);
            }
        }, intervalMs);

        if (signal) {
            signal.addEventListener(
                "abort",
                () => {
                    clearInterval(interval);
                    resolve(null);
                },
                { once: true },
            );
        }
    });
}

/**
 * Converts an HTML string into a single HTMLElement.
 * @param {string} html - The HTML string to parse.
 * @returns {HTMLElement} The parsed DOM element.
 */
export function createElementFromTemplate(html) {
    const template = document.createElement("template");
    template.innerHTML = html; // doesn't work with .trim() either.

    const element = template.content.firstElementChild;

    if (!(element instanceof HTMLElement)) return null;

    return element;
}

/**
 * Converts an HTML string into a single SVGElement.
 * @param {string} html - The HTML string to parse.
 * @returns {SVGElement} The parsed DOM SVGelement.
 */
export function createSvgElementFromTemplate(html) {
    const template = document.createElement("template");
    template.innerHTML = html; // doesn't work with .trim() either.

    const element = template.content.firstElementChild;

    if (!(element instanceof SVGElement)) return null;

    return element;
}

/**
 * Converts an HTML string into a DocumentFragment containing all siblings.
 * @param {string} html - The HTML string to parse.
 * @returns {DocumentFragment} The parsed DOM fragment.
 */
export function createFragmentFromTemplate(html) {
    const template = document.createElement("template");
    template.innerHTML = html.trim();

    const fragment = template.content;

    if (fragment.childNodes.length === 0) return null;

    return fragment;
}

/**
 * @callback onAddedHandler
 * @param {HTMLElement} element
 * @returns {void}
 */

/**
 * @callback onRemovedHandler
 * @param {HTMLElement} element
 * @returns {void}
 */

/**
 * @callback onAttributeHandler
 * @param {HTMLElement} element
 * @returns {void}
 */

/**
 * @typedef {Object} MutationCallbacks
 * @property {onAddedHandler} [onAdded] - Called for every individual HTMLElement added.
 * @property {onRemovedHandler} [onRemoved]
 * @property {onAttributeHandler} [onAttribute] - Called when attributes change.
 */

export class MutationWatcher {
    /**
     * @param {Node} targetNode
     * @param {MutationObserverInit} options
     */
    constructor(targetNode, options = { childList: true, subtree: true }) {
        this.targetNode = targetNode;
        this.options = options;
        this.observer = null;
    }

    /** @param {MutationCallbacks} callbacks */
    watch({ onAdded, onRemoved, onAttribute }) {
        this.observer = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                // 1. Handle Added Nodes
                if (onAdded && mutation.type === "childList") {
                    mutation.addedNodes.forEach((node) => {
                        if (node instanceof HTMLElement) onAdded(node);
                    });
                }

                // 2. Handle Removed Nodes
                if (onRemoved && mutation.type === "childList") {
                    mutation.removedNodes.forEach((node) => {
                        if (node instanceof HTMLElement) onRemoved(node);
                    });
                }

                // 3. Handle Attribute changes
                if (onAttribute && mutation.type === "attributes") {
                    if (mutation.target instanceof HTMLElement) {
                        onAttribute(mutation.target);
                    }
                }
            }
        });

        this.observer.observe(this.targetNode, this.options);
    }

    stop() {
        this.observer?.disconnect();
    }
}

/**
 * @param {number} ms
 * @param {Function} cb
 */
export function createTimer(ms, cb) {
    let timeoutId = null;

    return {
        /**
         * Starts or restarts the timer.
         * @param {number} [extraMs] - Optional override for the timeout duration.
         */
        start(extraMs) {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(cb, extraMs || ms);
        },
        cancel() {
            clearTimeout(timeoutId);
            timeoutId = null;
        },
    };
}

/**
 * @param {CSSStyleSheet} sheet
 * @returns {Promise<string|null>}
 */
export async function createHashFromSheet(sheet) {
    try {
        // If this throws (CORS), we bail immediately
        const rules = Array.from(sheet.cssRules);
        const cssContent = rules.map((r) => r.cssText).join("");

        const encoder = new TextEncoder();
        const hashBuf = await crypto.subtle.digest(
            "SHA-256",
            encoder.encode(cssContent),
        );
        const view = new Uint8Array(hashBuf, 0, 12);
        return [...view].map((b) => b.toString(16).padStart(2, "0")).join("");
    } catch {
        return null;
    }
}

/**
 * Generates a random 16-character hex string to mimic Gemini's chat IDs.
 * @param {number} [length=16]
 * @returns {string}
 */
export function generateHexHash(length = 16) {
    const chars = "0123456789abcdef";
    let result = "";
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

/**
 * Lift all immediate child nodes of `target` into the target's own position,
 * then remove `target`.
 *
 * @param {Element} target – Element whose children should be lifted.
 */
export function unwrapElement(target) {
    if (!(target instanceof Element)) return;

    const parent = target.parentNode;
    if (!parent) return;

    // 1. Snapshot all immediate child nodes (text, elements, etc.)
    const nodes = Array.from(target.childNodes);

    // 2. Lift them into the parent right before the target
    nodes.forEach((node) => parent.insertBefore(node, target));

    // 3. Remove the empty target wrapper
    parent.removeChild(target);
}

/**
 * Safely escapes HTML special characters.
 * @param {string} text - The raw text to escape.
 * @returns {string} The escaped safe HTML string.
 */
export function escapeHtml(text) {
    if (!text) return "";
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/**
 * Escapes regex special characters to prevent search queries from breaking RegExp.
 * @param {string} string - The raw search query.
 * @returns {string} The regex-safe escaped string.
 */
export function escapeRegExp(string) {
    if (!string) return "";
    return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Wraps matched search queries in standard <mark> tags after safely escaping HTML.
 * @param {string} snippet - The surrounding snippet.
 * @param {string} query - The search query.
 * @param {string} [className=""] - Optional class to apply to the mark tag.
 * @returns {string} The safely highlighted HTML snippet.
 */
export function safeHighlight(snippet, query, className = "") {
    const safeText = escapeHtml(snippet);
    if (!query) return safeText;

    const escapedQuery = escapeRegExp(query);
    const regex = new RegExp(`(${escapedQuery})`, "gi");
    const classAttr = className ? ` class="${className}"` : "";
    return safeText.replace(regex, `<mark${classAttr}>$1</mark>`);
}

/**
 * Highlights matches of a query within a plain text string by returning a DocumentFragment.
 *
 * @param {string} text - The raw text content.
 * @param {string} query - The query to highlight.
 * @param {string} [className=""] - Optional class to apply to the mark tags.
 * @returns {DocumentFragment}
 */
export function highlightText(text, query, className = "") {
    const fragment = document.createDocumentFragment();
    if (!query) {
        fragment.appendChild(document.createTextNode(text));
        return fragment;
    }

    const escapedQuery = escapeRegExp(query);
    const regex = new RegExp(`(${escapedQuery})`, "gi");
    const parts = text.split(regex);

    // Note: When split() is called with a RegExp containing a capturing group (e.g. `/(query)/`),
    // It splits on start and end of `query`.
    // Example:
    // - "This is python code"
    // - text.split(/(python)/gi)
    // - The resulting array is: ['This is ', 'python', ' code']

    parts.forEach((part, index) => {
        if (index % 2 === 0) {
            if (part) {
                fragment.appendChild(document.createTextNode(part));
            }
        } else {
            // Index 1 is guaranteed to only have the match.
            const mark = document.createElement("mark");
            if (className) {
                mark.className = className;
            }
            mark.textContent = part;
            fragment.appendChild(mark);
        }
    });

    return fragment;
}

/**
 * Extracts a snippet around the matched keyword.
 *
 * NOTE: we don't add '...' to the end of the snippet because the searchResult css does it automatically
 * CHORE: this should be moved back to search.js it's not very generic.
 * @param {string} text - The raw body text of the turn.
 * @param {string} query - The query keyword.
 * @param {number} maxChars - The maximum visual character limit for the snippet.
 * @returns {string} The text snippet.
 */
export function extractSurroundingSnippet(text, query, maxChars) {
    if (!text) return "";

    const lines = text.split("\n");
    let selectedLine = "";

    // 1. Select the line (either the first matching line or the first non-empty fallback line)
    if (query) {
        const lowerQuery = query.toLowerCase();
        const match = lines.find((line) =>
            line.toLowerCase().includes(lowerQuery),
        );
        if (match) {
            selectedLine = match.trim();
        }
    }

    if (!selectedLine) {
        const fallback = lines.find((line) => line.trim() !== "");
        selectedLine = fallback ? fallback.trim() : "";
    }

    if (!selectedLine) return "";

    // 2. Return short lines whole
    if (selectedLine.length <= maxChars) {
        return selectedLine;
    }

    // 3. Slice and pad long lines
    let start = 0;
    let end = maxChars;

    if (query) {
        const index = selectedLine.toLowerCase().indexOf(query.toLowerCase());
        if (index !== -1) {
            // Distribute remaining context padding equally on both sides of the match.
            const totalPadding = Math.max(0, maxChars - query.length);
            const sidePadding = Math.floor(totalPadding / 2);

            start = index - sidePadding;
            end = start + maxChars;

            // clamp if bounds exceed the line length
            if (start < 0) {
                start = 0;
                end = Math.min(selectedLine.length, maxChars);
            } else if (end > selectedLine.length) {
                end = selectedLine.length;
                start = Math.max(0, end - maxChars);
            }

            // Adjust start right by 3 to leave room for the leading ellipsis "..."
            if (start > 0) {
                start = Math.min(index, start + 3);
            }
        }
        //---------------------------------------------------------------------------------
    }

    let snippet = selectedLine.slice(start, end);

    // Prepend leading ellipsis if cut off on the left (CSS handles the right)
    if (start > 0) {
        snippet = "..." + snippet;
    }

    return snippet;
}

/**
 * Formats a timestamp into a Gemini-style date string.
 * Format: "May 9" (current year) or "Nov 16, 2025" (different year)
 * @param {number} timestamp - The timestamp in milliseconds.
 * @returns {string} The formatted date string.
 */
export function formatDate(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();

    if (
        date.getDate() === now.getDate() &&
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear()
    ) {
        return "Today";
    }

    const months = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
    ];
    const month = months[date.getMonth()];
    const day = date.getDate();
    const year = date.getFullYear();

    if (year === now.getFullYear()) {
        return `${month} ${day}`;
    }
    return `${month} ${day}, ${year}`;
}

/** @param {number} ms @returns {Promise<void>} */
export function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
