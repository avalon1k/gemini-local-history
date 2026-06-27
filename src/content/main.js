/* main.js */
import * as Find from "content/dom/finder.js";
import * as Observers from "content/observers/observers.js";
import * as Lifecycle from "content/lifecycle.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";

Logger.Lifecycle.LOG_INJECTED(State.Session.instanceId);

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
    await browser.storage.local.set({ ACTIVITY_STATUS: activityStatus });

    // 3. Attach Storage Listener
    Lifecycle.setupLocalStorageListener();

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
