import Converter from "openapi-to-postmanv2";
import fs from "fs";
import path from "path";

const openApiPath = path.resolve(__dirname, "../../../../openapi/openapi.json");
const outputPath = path.resolve(__dirname, "../../../../openapi/postman-collection.json");

const openapiData = fs.readFileSync(openApiPath, "utf8");

Converter.convert({ type: "string", data: openapiData }, {}, (err, result) => {
  if (err) {
    console.error("Conversion error:", err);
    process.exit(1);
  }
  if (!(result as any).result) {
    console.error("Conversion failed:", JSON.stringify(result, null, 2));
    process.exit(1);
  }
  const collection = (result as any).output[0].data;
  fs.writeFileSync(outputPath, JSON.stringify(collection, null, 2));
  console.log(`Postman collection written to ${outputPath}`);
});