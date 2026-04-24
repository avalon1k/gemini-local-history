import { initDB } from "../db.js";
import { initRenderer } from "./renderer.js";
import { initSidebar } from "./sidebar.js";
import { initObserver } from "./observer.js";
import { installUrlEventBridge } from "./urlEventBridge.js";

// src/content/main.js
console.log("!!! MANIFEST INJECTION SUCCESSFUL !!!");

async function bootstrap() {
    try {
        installUrlEventBridge(); // doesn't require DOM to be ready.
        await initDB();
        initRenderer();
        initSidebar();
        initObserver();
        console.log("Gemini Local History: Bootstrapped successfully.");
    } catch (e) {
        console.error("Bootstrap failed:", e);
    }
}

bootstrap();
