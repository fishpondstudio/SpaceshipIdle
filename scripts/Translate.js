const { execFileSync } = require("node:child_process");
const { readFileSync, readdirSync, writeFileSync } = require("node:fs");
const { join, relative } = require("node:path");
const { ROOT, loadParser } = require("./ParseSource");

// Without flags, this script only validates and never changes files
const FLAGS = {
   "--write": "Add keys missing from other languages, using the English text",
   "--prune": "Same as --write, and delete keys that are not used or not in English",
   "--sort": "Same as --write, and sort English keys alphabetically",
   "--reset": "Same as --write, and replace ALL translations with the English text",
};

const LANG_PATH = join(ROOT, "packages/client/src/languages");
const SOURCE_PATHS = ["packages/client/src", "packages/shared/src"].map((p) => join(ROOT, p));

const HTML_TAG = /<\/?[a-z][^>]*>/i;
const HTML_WRAPPERS = new Set(["html", "htmlText"]);

function getSourceFiles(dir) {
   return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
         return path === LANG_PATH ? [] : getSourceFiles(path);
      }
      return /\.tsx?$/.test(entry.name) && !entry.name.endsWith(".d.ts") ? [path] : [];
   });
}

function getVariableName(fileName) {
   return fileName.replace(".ts", "").replaceAll("-", "_").toUpperCase();
}

function readLanguage(fileName) {
   const content = readFileSync(join(LANG_PATH, fileName), "utf8");
   // biome-ignore lint/security/noGlobalEval: language files are our own source code
   return eval(`(${content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1)})`);
}

function formatLanguage(fileName, translations) {
   const biome = require.resolve("@biomejs/biome/bin/biome");
   return execFileSync(process.execPath, [biome, "format", `--stdin-file-path=${join(LANG_PATH, fileName)}`], {
      cwd: ROOT,
      encoding: "utf8",
      input: `export const ${getVariableName(fileName)} = ${JSON.stringify(translations)};`,
   });
}

// On Windows, editors and type checkers can lock a file for a moment after it changes
async function writeWithRetry(path, content) {
   for (let attempt = 1; ; attempt++) {
      try {
         writeFileSync(path, content);
         return;
      } catch (error) {
         if (attempt >= 20) throw error;
         await new Promise((done) => setTimeout(done, 250));
      }
   }
}

function isMetadata(key) {
   return key.startsWith("$$");
}

function getTokens(str) {
   return Array.from(str.matchAll(/\$(\d+)/g), (m) => Number(m[1]));
}

function formatTokens(tokens) {
   return tokens.map((t) => `$${t}`).join(", ") || "none";
}

function validateEnglish(en, report) {
   for (const [key, value] of Object.entries(en)) {
      if (isMetadata(key)) continue;
      const tokens = getTokens(value);
      const unique = new Set(tokens);
      for (let i = 1; i <= Math.max(0, ...tokens); i++) {
         if (!unique.has(i)) {
            report("en.ts", `${key}: tokens should start from $1 without gaps, but $${i} is missing`);
         }
      }
      if (unique.has(0)) {
         report("en.ts", `${key}: tokens should start from $1, not $0`);
      }
      const keyTokens = getTokens(key);
      if (keyTokens.join() !== tokens.join()) {
         report(
            "en.ts",
            `${key}: tokens in the key (${formatTokens(keyTokens)}) do not match the text (${formatTokens(tokens)})`,
         );
      }
   }
}

function validateLanguage(fileName, language, en, report) {
   for (const [key, value] of Object.entries(language)) {
      if (isMetadata(key) || !Object.hasOwn(en, key)) continue;
      // Translations can use tokens in a different order, or more than once
      const expected = [...new Set(getTokens(en[key]))].sort((a, b) => a - b);
      const actual = [...new Set(getTokens(value))].sort((a, b) => a - b);
      if (expected.join() !== actual.join()) {
         report(fileName, `${key}: should use ${formatTokens(expected)}, but uses ${formatTokens(actual)}`);
      }
   }
}

function validateSource(ast, en, isTsx, usedKeys, report) {
   const visit = (node, insideHtml) => {
      if (Array.isArray(node)) {
         for (const n of node) visit(n, insideHtml);
         return;
      }
      if (!node || typeof node !== "object") return;

      if (node.type === "MemberExpression" && node.object.name === "L") {
         if (node.computed) {
            report(node, "L should be used with a direct key: L.KeyName");
         } else {
            usedKeys.add(node.property.name);
         }
      }

      if (node.type === "CallExpression" && node.callee.name === "$t") {
         validateCall(node, insideHtml);
      }

      const isWrapper = node.type === "CallExpression" && HTML_WRAPPERS.has(node.callee.name);
      for (const child of Object.values(node)) visit(child, insideHtml || isWrapper);
   };

   const validateCall = (node, insideHtml) => {
      const [first, ...args] = node.arguments;
      if (first?.type !== "MemberExpression" || first.object.name !== "L" || first.computed) {
         report(node, "The first argument of $t() should be a direct key: $t(L.KeyName)");
         return;
      }
      const key = first.property.name;
      if (!Object.hasOwn(en, key)) {
         report(node, `${key}: not in en.ts`);
         return;
      }
      const expected = Math.max(0, ...getTokens(en[key]));
      if (args.some((a) => a.type === "SpreadElement")) {
         report(node, `${key}: arguments of $t() cannot be spread, because they cannot be counted`);
      } else if (args.length !== expected) {
         report(node, `${key}: expected ${expected} argument(s), got ${args.length}`);
      }
      // In .ts files the text is returned to a caller, which is responsible for rendering it
      if (isTsx && !insideHtml && HTML_TAG.test(en[key])) {
         report(node, `${key}: contains HTML and needs html(), or htmlText() if it is rendered somewhere else`);
      }
   };

   visit(ast, false);
}

async function main() {
   const flags = new Set(process.argv.slice(2).filter((f) => f !== "--"));
   const unknown = [...flags].filter((f) => !Object.hasOwn(FLAGS, f));
   if (unknown.length > 0) {
      console.log(`❌ Unknown flag: ${unknown.join(", ")}`);
      for (const [flag, desc] of Object.entries(FLAGS)) console.log(`   ${flag}  ${desc}`);
      process.exit(1);
   }

   const parse = await loadParser();
   const errors = [];
   const report = (file, message) => errors.push(`❌ ${file}\n   ${message}`);

   let en = readLanguage("en.ts");
   const languages = new Map(
      readdirSync(LANG_PATH)
         .filter((f) => f.endsWith(".ts") && f !== "en.ts")
         .map((f) => [f, readLanguage(f)]),
   );

   validateEnglish(en, report);
   for (const [fileName, language] of languages) {
      validateLanguage(fileName, language, en, report);
   }

   const usedKeys = new Set();
   for (const file of SOURCE_PATHS.flatMap(getSourceFiles)) {
      const content = readFileSync(file, "utf8");
      validateSource(parse(file, content), en, file.endsWith(".tsx"), usedKeys, (node, message) => {
         const line = content.slice(0, node.start).split("\n").length;
         report(`${relative(ROOT, file).replaceAll("\\", "/")}:${line}`, message);
      });
   }

   const unused = Object.keys(en).filter((key) => !isMetadata(key) && !usedKeys.has(key));
   console.log(`🟡 en.ts: ${unused.length} unused key(s)`);
   for (const [fileName, language] of languages) {
      const missing = Object.keys(en).filter((key) => !Object.hasOwn(language, key)).length;
      const leftover = Object.keys(language).filter((key) => !Object.hasOwn(en, key)).length;
      if (missing > 0 || leftover > 0) {
         console.log(`🟡 ${fileName}: ${missing} missing key(s), ${leftover} key(s) not in English`);
      }
   }

   if (errors.length > 0) {
      for (const error of errors) console.log(error);
      console.log(`❌ Found ${errors.length} error(s). No files were changed`);
      process.exit(1);
   }

   if (flags.size === 0) {
      console.log("🟢 Translation is valid. No files were changed");
      return;
   }

   if (flags.has("--prune")) {
      for (const key of unused) {
         console.log(`Translation not used: ${key}`);
         delete en[key];
      }
   }
   if (flags.has("--sort")) {
      en = Object.fromEntries(Object.entries(en).sort(([a], [b]) => a.localeCompare(b)));
   }
   const output = new Map([["en.ts", formatLanguage("en.ts", en)]]);

   for (const [fileName, language] of languages) {
      const result = {};
      for (const [key, value] of Object.entries(language)) {
         if (Object.hasOwn(en, key)) {
            result[key] = flags.has("--reset") && !isMetadata(key) ? en[key] : value;
         } else if (!flags.has("--prune")) {
            result[key] = value;
         }
      }
      for (const [key, value] of Object.entries(en)) {
         if (!Object.hasOwn(result, key)) {
            result[key] = value;
         }
      }
      output.set(fileName, formatLanguage(fileName, result));
   }

   for (const [fileName, content] of output) {
      await writeWithRetry(join(LANG_PATH, fileName), content);
   }

   console.log("🟢 Translation has been updated");
}

main().catch((error) => {
   console.error(error);
   process.exit(1);
});
