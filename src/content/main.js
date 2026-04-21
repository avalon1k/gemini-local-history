// import { initDB } from "../db.js";
// import { initObserver } from "./observer.js";
// import { initSidebar } from "./sidebar.js";
// import { initRenderer } from "./renderer.js";

/**
 * Main Entry Point
 * Orchestrates the initialization of the Gemini Local History extension.
 */
async function bootstrap() {
    try {
        console.log("test");
        // 1. Initialize Database
        // We must ensure Dexie is ready before any components try to read/write.
        await initDB();
        console.log("Gemini Local History: Database initialized.");

        // 2. Initialize Renderer
        // We start the renderer early so it can begin looking for the
        // conversation-container to perform the Parent A/B swap setup.
        initRenderer();

        // 3. Initialize Sidebar
        // Sets up the MutationObserver for the sidebar state and
        // handles the injection of local history items.
        initSidebar();

        // 4. Initialize Observer
        // Finally, start watching for new model responses to save them to the DB.
        // We do this last to ensure the rest of the infrastructure is stable.
        initObserver();

        console.log(
            "Gemini Local History: Extension successfully bootstrapped.",
        );
    } catch (error) {
        console.error(
            "Gemini Local History: Critical failure during bootstrap:",
            error,
        );
    }
}

// Run the bootstrap process
debugger; // This forces the browser to pause and open the debugger
console.log("test2");
bootstrap();
