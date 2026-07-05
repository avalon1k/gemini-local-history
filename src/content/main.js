/* main.js */
import * as Find from "content/dom/finder.js";
import * as Observers from "content/observers/observers.js";
import * as Lifecycle from "content/lifecycle.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

Logger.Lifecycle.LOG_INJECTED(State.Session.instanceId);

// TODO @priority(low): make sure to document that removing the extension clears localstorage.
// Reinstalling will not have accurate chat/turn counts. IDB will persist, but the chat/turn count won't.

// NOTE: "Clear all data for website" on *.google.com in firefox 151 also deletes gemini's IDB.
// I don't know how to fix this, or if it's even possible.
// Very annoying because clearing data for accounts.google.com will also affect GLH.
// all subdomains are collateral damage.
// Needs documentation in the README

/**
 * Bootstraps the extension on page load.
 * Reads email, activity status, and extension status, then starts if conditions are met.
 * @returns {Promise<void>}
 */
async function bootstrap() {
    const email = Find.email(); // this always exists at document_end
    if (!email) {
        // NOTE: we do not support signed out gemini because you can't open sidebar.
        Logger.Lifecycle.ERR_NO_EMAIL();
        return;
    }
    State.Session.email = email;

    // 1. Get State
    const activityStatus = await Lifecycle.activityStatus(); // true = ON
    const extensionStatus = await Lifecycle.extensionStatus();

    // 2. Save State
    Logger.Lifecycle.LOG_ACTIVITY(activityStatus);

    // Only write if changed — avoids triggering onChanged in other same-email tabs unnecessarily
    const activityKey = `ACTIVITY_STATUS_${email}`;
    const stored = await browser.storage.local.get(activityKey);
    if (stored[activityKey] !== activityStatus) {
        await browser.storage.local.set({ [activityKey]: activityStatus });
    }

    // 3. Attach Storage Listeners
    Lifecycle.setupLocalStorageListener();
    Lifecycle.setupPurgeListener();

    // 4. activity OFF and extension ON
    const shouldRun = !activityStatus && extensionStatus;
    if (shouldRun) {
        // Await boot so it fully finishes before we attach the DOM observer (avoid potential race)
        await Lifecycle.startExtension();
    }

    // CHORE: instead of attaching observer at the end here (bad coupling and layer breach)
    // we should just make startExtension() call it, and use file scope `initialized` state.
    // It won't follow our existing init/cleanup pattern, but at least we don't have to have it in main.js

    // 5. Attach DOM Observer safely at the end (avoid potential race)
    Observers.initActivity();
}

bootstrap();
