import { initDB } from "content/db.js";
import { initObservers } from "content/observers.js";
import * as Find from "content/dom/finder.js";
import { State } from "content/core/state.js";

// src/content/main.js
console.log("!!! MANIFEST INJECTION SUCCESSFUL !!!");

async function bootstrap() {
    const email = Find.email();
    if (!email) {
        console.error("CRITICAL ERROR: email not found.");
        return;
    }
    State.email = email;

    try {
        await initDB();
        initObservers();
        console.log("Gemini Local History: Bootstrapped successfully.");
    } catch (e) {
        console.error("Bootstrap failed:", e);
    }
}

bootstrap();
