const { createRequire } = require("node:module");
const { join, resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

const ROOT = resolve(__dirname, "..");

// TypeScript 7 has no parser API, and Vite is only installed in the client
async function loadParser() {
   const vite = createRequire(join(ROOT, "packages/client/package.json")).resolve("vite");
   const { parseAst } = await import(pathToFileURL(vite).href);
   return (file, content) => parseAst(content, { lang: file.endsWith(".tsx") ? "tsx" : "ts" }).body;
}

module.exports = { ROOT, loadParser };
