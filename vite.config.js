import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
    build: {
        outDir: "dist",
        rollupOptions: {
            input: {
                // Points to your main content script entry
                content: resolve(__dirname, "src/content/main.js"),
            },
            output: {
                // Ensures the filename stays predictable for manifest.json
                entryFileNames: `[name].js`,
                chunkFileNames: `[name].js`,
                assetFileNames: `[name].[ext]`,
            },
        },
    },
});
