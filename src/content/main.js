/* main.js */
import * as Find from "content/dom/finder.js";
import { State } from "content/core/state.js";
import { Logger } from "content/core/logger.js";
import {
    startExtension,
    extensionStatus,
    initLocalStorageListener as setupLocalStorageListener,
} from "content/core/lifecycle.js";
import { initActivityObserver } from "content/observers.js";

Logger.Lifecycle.LOG_INJECTED(State.Session.instanceId);

/**
 * Bootstraps the extension on page load.
 * Reads email and activity status, then starts if conditions are met.
 * @returns {Promise<void>}
 */
async function bootstrap() {
    const email = Find.email(); // this always exists at document_end
    if (!email) {
        // NOTE: we currently do not supported signed out gemini because nagBox and activityStatus
        // in the future if I do support it, I should just make a custom "signed_out" email here.
        Logger.Lifecycle.ERR_NO_EMAIL();
        return;
    }
    State.Session.email = email;

    const activityStatus = await initActivityObserver();
    Logger.Lifecycle.LOG_ACTIVITY(activityStatus);
    await browser.storage.local.set({ ACTIVITY_STATUS: activityStatus });

    setupLocalStorageListener();

    // if Activity ON || extension disabled -> end here
    if (activityStatus || !(await extensionStatus())) return;

    startExtension();
}

bootstrap();
