import { OpenApiGeneratorV3 } from "@asteasolutions/zod-to-openapi";
import { registry } from "./registry";
import { writeFileSync } from "fs";
import { resolve } from "path";

const generator = new OpenApiGeneratorV3(registry.definitions);
const doc = generator.generateDocument({
  openapi: "3.0.3",
  info: {
    title: "Smart Condominium API",
    version: "0.1.0",
    description: "Prototype API & Integration Contract — generated from Zod schemas",
  },
  servers: [{ url: "http://localhost:4000/api/v1" }],
});

const outPath = resolve(__dirname, "../../../../openapi/openapi.json");
writeFileSync(outPath, JSON.stringify(doc, null, 2));
console.log(`OpenAPI written to ${outPath}`);