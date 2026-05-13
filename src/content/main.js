/* main.js */
import * as Find from "content/dom/finder.js";
import * as Router from "content/core/router.js";
import * as Events from "content/core/customEvents.js";
import { State } from "content/core/state.js";
import { initDB } from "content/db.js";
import { initAppObservers, initGlobalObservers } from "content/observers.js";

// src/content/main.js
console.log("!!! MANIFEST INJECTION SUCCESSFUL !!!", `${State.instanceId}`);

async function bootstrap() {
    const email = Find.email();
    State.email = email;
    if (!email) {
        console.error("Gemini Local History: email not found.");
        return; // we have to end here. (email change requires refresh, so this is safe)
    }

    try {
        await initDB();

        // TODO: I'm not a huge fan of main.js handling logic.
        // I'm not sure if I would prefer to opposite though; where main.js imports a helper fn that sets up.

        // Always run global observers (Sidebar, Overlays)
        initGlobalObservers();

        // Initial check for /app (before message listener is ready)
        if (Router.isAppUrl(window.location.href)) {
            initAppObservers();
        }

        // SPA navigation listener
        browser.runtime.onMessage.addListener((message) => {
            if (message.type === Events.Mode.BROWSER_URL_CHANGE) {
                // NOTE: This fires twice on internal /app pushState calls (sidebar navigation).
                // This is fine. It is handled by state guards in handleNavigation().
                console.log("SPA Navigated to:", message.url);
                Router.handleNavigation(message.url);
            }
        });

        console.log("Gemini Local History: Bootstrapped successfully.");
        //---------------------------------------------------------//
    } catch (e) {
        console.error("Bootstrap failed:", e);
    }
}

bootstrap();
