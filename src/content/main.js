/* main.js */
import { initDB } from "content/db.js";
import { initObservers } from "content/observers.js";
import * as Find from "content/dom/finder.js";
import { State } from "content/core/state.js";

// src/content/main.js
console.log("!!! MANIFEST INJECTION SUCCESSFUL !!!", `${State.instanceId}`);

async function bootstrap() {
    const email = Find.email();
    if (!email) {
        console.error("Gemini Local History: email not found.");
        return; // we have to end here.
    }
    State.email = email;
    State.browserUrl.add(window.location.href);

    try {
        await initDB();
        initObservers();
        browser.runtime.onMessage.addListener((message) => {
            if (message.type === "LOCATION_CHANGED") {
                console.log("SPA Navigated to:", message.url);
                // Trigger your specific endpoint logic here
            }
        });
        console.log("Gemini Local History: Bootstrapped successfully.");
        //---------------------------------------------------------//
    } catch (e) {
        console.error("Bootstrap failed:", e);
    }
}

bootstrap();
