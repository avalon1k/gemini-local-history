import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
    build: {
        outDir: "dist",
        emptyOutDir: true,
        rollupOptions: {
            input: resolve(__dirname, "src/content/main.js"),
            output: {
                // This is the critical part for Content Scripts
                format: "iife",
                entryFileNames: "content.js",
                // This ensures all your imports (Dexie, etc.) are bundled into this one file
                inlineDynamicImports: true,
            },
        },
    },
    resolve: {
        alias: {
            // Use the function you imported directly
            content: resolve(__dirname, "./src/content"),
        },
    },
});
