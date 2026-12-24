const { resolve } = require("node:path");

const ROOT = resolve(__dirname, "..");

// TypeScript 7 has no parser API
async function loadParser() {
   const { parseAst } = await import("vite");
   return (file, content) => parseAst(content, { lang: file.endsWith(".tsx") ? "tsx" : "ts" }).body;
}

module.exports = { ROOT, loadParser };
