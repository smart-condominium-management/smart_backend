import { OpenApiGeneratorV3 } from "@asteasolutions/zod-to-openapi";
import { registry } from "./registry";
import { registerAllPaths } from "./routes";
import { writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";

// Register all routes
registerAllPaths(registry);

const generator = new OpenApiGeneratorV3(registry.definitions);
const doc = generator.generateDocument({
  openapi: "3.0.3",
  info: {
    title: "Smart Condominium API",
    version: "0.1.0",
    description: "Prototype API & Integration Contract — generated from Zod schemas",
  },
  servers: [
    { url: "https://smart-backend-d003.onrender.com", description: "Production (Render)" },
    { url: "http://localhost:4000", description: "Local dev" },
  ],
});

const outPath = resolve(__dirname, "../../../../openapi/openapi.json");
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(doc, null, 2));
console.log(`OpenAPI written to ${outPath}`);