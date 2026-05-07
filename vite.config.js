import { defineConfig } from "vite";
import { resolve } from "path";
import webExtension from "vite-plugin-web-extension";

export default defineConfig({
    plugins: [
        webExtension({
            browser: "firefox",
            disableAutoLaunch: true, // Prevents the browser from opening
        }),
    ],
    resolve: {
        alias: {
            content: resolve(__dirname, "./src/content"),
        },
    },
});
