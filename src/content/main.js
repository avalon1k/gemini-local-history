import { initDB } from "content/db.js";
import { initObservers } from "content/observers.js";

// src/content/main.js
console.log("!!! MANIFEST INJECTION SUCCESSFUL !!!");

async function bootstrap() {
    try {
        await initDB();
        initObservers();
        console.log("Gemini Local History: Bootstrapped successfully.");
    } catch (e) {
        console.error("Bootstrap failed:", e);
    }
}

bootstrap();
