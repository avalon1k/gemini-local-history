import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
    build: {
        outDir: "dist",
        lib: {
            entry: resolve(__dirname, "src/content/main.js"),
            name: "GeminiLocalHistory",
            formats: ["iife"],
            fileName: () => "content.js",
        },
        rollupOptions: {
            output: {
                extend: true,
            },
        },
    },
});
