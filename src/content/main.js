/* main.js */
import * as Find from "content/dom/finder.js";
import * as Router from "content/core/router.js";
import * as Events from "content/core/customEvents.js";
import { State } from "content/core/state.js";
import { initDB } from "content/db.js";
import { initObservers, cleanupObservers } from "content/observers.js";

// src/content/main.js
console.log("!!! MANIFEST INJECTION SUCCESSFUL !!!", `${State.instanceId}`);

async function bootstrap() {
    let url = window.location.href;
    State.browserUrl.add(url);

    const email = Find.email();
    State.email = email;
    if (!email) {
        console.error("Gemini Local History: email not found.");
        return; // we have to end here.
    }

    try {
        await initDB();

        // Initial check for /app
        if (Router.isAppUrl(url)) initObservers();

        // Listener for /app
        browser.runtime.onMessage.addListener((message) => {
            if (message.type === Events.Mode.BROWSER_URL_CHANGE) {
                console.log("SPA Navigated to:", message.url);

                if (url === message.url) return; // Prevents duplicate init

                Router.handleNavigation(
                    message.url,
                    initObservers,
                    cleanupObservers,
                );
                url = null; // allow initial url value calls now.
            }
        });

        console.log("Gemini Local History: Bootstrapped successfully.");
        //---------------------------------------------------------//
    } catch (e) {
        console.error("Bootstrap failed:", e);
    }
}

bootstrap();
