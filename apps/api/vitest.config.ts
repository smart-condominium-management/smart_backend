import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    setupFiles: ["./tests/setup.ts"],
    testTimeout: 15000,
    hookTimeout: 15000,
    
    // 🔥 THE FIX: Force sequential execution
    pool: "forks", 
    poolOptions: {
      forks: {
        singleFork: true, 
      },
    },
    sequence: {
      concurrent: false,
      hooks: "stack",
    },
  },
});