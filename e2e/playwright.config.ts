import { defineConfig, devices } from "@playwright/test";

// Aplikacija mora že teči (docker compose up -d).
export default defineConfig({
  testDir: "./tests",
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://localhost:5173",
    video: "retain-on-failure",
  },
});
