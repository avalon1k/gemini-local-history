import { defineConfig } from "vite";
import { resolve } from "path";
import { globSync } from "fs";
import webExtension from "vite-plugin-web-extension";

export default defineConfig({
    plugins: [
        webExtension({
            browser: "firefox",
            disableAutoLaunch: true, // Prevents the browser from opening
            watchFilePaths: [
                ...globSync("src/popup/**/*"),
                ...globSync("src/styles/**/*"),
            ].map((p) => resolve(__dirname, p)),
        }),
    ],
    resolve: {
        alias: {
            content: resolve(__dirname, "./src/content"),
        },
    },
});
