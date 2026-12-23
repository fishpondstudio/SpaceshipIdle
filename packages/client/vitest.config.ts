import { defineConfig } from "vitest/config";

// Takes precedence over vite.config.ts, whose AssetPack plugin would start watching and writing textures
export default defineConfig({
   test: {
      environment: "node",
   },
});
