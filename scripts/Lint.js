const { existsSync, readFileSync, statSync } = require("node:fs");
const { createRequire } = require("node:module");
const { dirname, join, relative, resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

const ROOT = resolve(__dirname, "..");
const CLIENT = join(ROOT, "packages/client/src");
const SHARED = "@project/shared/";

// The battle simulation has to run without a browser, so nothing it imports can lead to UI code
const ENTRIES = ["game/logic/BattleLogic.ts", "game/logic/Runtime.ts"].map((f) => join(CLIENT, f));
const UI_PACKAGE = /^(react|react-dom|pixi\.js|pixi-filters|@pixi\/.+|@mantine\/.+|@floating-ui\/.+|@tanstack\/react-.+)(\/|$)/;
const UI_FILE = /\.(tsx|css)$|^packages\/client\/src\/(ui|scenes)\//;

function toPath(file) {
   return relative(ROOT, file).replaceAll("\\", "/");
}

function resolveImport(from, specifier) {
   const path = specifier.split("?")[0];
   const base = path.startsWith(SHARED)
      ? join(ROOT, "packages/shared", path.slice(SHARED.length))
      : resolve(dirname(from), path);
   return ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]
      .map((ext) => base + ext)
      .find((f) => existsSync(f) && statSync(f).isFile());
}

function isTypeOnly(node) {
   const kind = node.importKind ?? node.exportKind;
   if (kind === "type") return true;
   return node.specifiers?.length > 0 && node.specifiers.every((s) => (s.importKind ?? s.exportKind) === "type");
}

function getImports(node, result = []) {
   if (Array.isArray(node)) {
      node.forEach((n) => getImports(n, result));
   } else if (node && typeof node === "object") {
      if (/^(Import|ExportNamed|ExportAll)Declaration$/.test(node.type) && node.source && !isTypeOnly(node)) {
         result.push(node.source.value);
      }
      if (node.type === "ImportExpression" && typeof node.source.value === "string") {
         result.push(node.source.value);
      }
      Object.values(node).forEach((n) => getImports(n, result));
   }
   return result;
}

async function main() {
   // TypeScript 7 has no parser API, and Vite is only installed in the client
   const vite = createRequire(join(ROOT, "packages/client/package.json")).resolve("vite");
   const { parseAst } = await import(pathToFileURL(vite).href);

   const errors = [];
   const importedBy = new Map(ENTRIES.map((f) => [f, null]));

   const report = (message, file) => {
      const chain = [];
      for (let f = file; f; f = importedBy.get(f)) {
         chain.unshift(toPath(f));
      }
      errors.push(`${message}\n   ${chain.join("\n   -> ")}`);
   };

   // A Map visits entries that are added while iterating
   for (const file of importedBy.keys()) {
      if (UI_FILE.test(toPath(file))) {
         report("UI file", file);
         continue;
      }
      if (!file.endsWith(".ts")) {
         continue;
      }
      for (const specifier of getImports(parseAst(readFileSync(file, "utf-8"), { lang: "ts" }).body)) {
         if (UI_PACKAGE.test(specifier)) {
            report(`UI package "${specifier}"`, file);
            continue;
         }
         if (!specifier.startsWith(".") && !specifier.startsWith(SHARED)) {
            continue;
         }
         const target = resolveImport(file, specifier);
         if (!target) {
            report(`Cannot resolve "${specifier}"`, file);
         } else if (!importedBy.has(target)) {
            importedBy.set(target, file);
         }
      }
   }

   if (errors.length > 0) {
      console.log("🟡 Battle simulation should not import UI code");
      errors.forEach((e) => {
         console.log(e);
      });
      process.exit(1);
   }
   console.log(`🟢 Battle simulation does not import UI code (${importedBy.size} files checked)`);
}

main();
