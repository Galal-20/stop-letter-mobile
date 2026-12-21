/**
 * Build step: flattens the layered ES modules in src/ into one classic script.
 *
 * Why this exists: the app ships without a bundler and must run when
 * index.html is opened straight from the folder. A browser refuses to load an
 * ES module over file://, so the page loads app.bundle.js as a normal script
 * instead. The layer folders stay exactly as they are; this file only flattens
 * them, keeping each module in its own scope.
 *
 * Zero dependencies on purpose, so `npm install` stays as light as it is.
 * Supported syntax: named imports, namespace imports, default imports, and the
 * `export` forms used here (function, class, const/let/var, export lists).
 * Anything else stops the build instead of being bundled silently.
 *
 * Usage: node scripts/bundle.mjs
 */

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ENTRY = "src/main.js";
const OUTPUT = "app.bundle.js";

const idOf = (absPath) => relative(ROOT, absPath).split(sep).join("/");

const IMPORT_STATEMENT = /^import\s+(?:([\s\S]*?)\s+from\s+)?["']([^"']+)["'];?[ \t]*$/gm;
const EXPORT_DECLARATION = /^export\s+(async\s+function|function|class|const|let|var)\s+([A-Za-z_$][\w$]*)/gm;
const EXPORT_LIST = /^export\s*\{([^}]*)\}\s*;?[ \t]*$/gm;

/** Reads one module and lists what it exports, without rewriting anything yet. */
function inspect(absPath) {
  const source = readFileSync(absPath, "utf8");
  const file = idOf(absPath);

  if (/^export\s+default\b/m.test(source)) fail(file, "export default is not supported by this bundler");
  if (/^export\s+\*/m.test(source)) fail(file, "export * is not supported by this bundler");
  if (/\bimport\.meta\b/.test(source)) fail(file, "import.meta is not supported by this bundler");

  const exports = new Set();
  for (const match of source.matchAll(EXPORT_DECLARATION)) exports.add(match[2]);
  for (const match of source.matchAll(EXPORT_LIST)) {
    for (const part of match[1].split(",")) {
      const name = part.trim().split(/\s+as\s+/).pop().trim();
      if (name) exports.add(name);
    }
  }

  const imports = [];
  for (const match of source.matchAll(IMPORT_STATEMENT)) {
    const clause = (match[1] || "").trim();
    const specifier = match[2];
    if (/^[a-z]+:/i.test(specifier)) {
      fail(file, 'external import "' + specifier + '". Load it with a dynamic import() inside the module instead.');
    }
    if (!specifier.startsWith(".")) {
      fail(file, 'bare import "' + specifier + '". Use a relative path.');
    }
    imports.push({ clause, specifier, target: resolve(dirname(absPath), specifier) });
  }

  return { file, absPath, source, exports, imports };
}

function fail(file, message) {
  throw new Error("bundle: " + file + ": " + message);
}

/** Walks the import graph from the entry, dependencies first, rejecting cycles. */
function collect() {
  const modules = new Map();
  const order = [];
  const stack = [];

  function visit(absPath) {
    const file = idOf(absPath);
    if (modules.has(file)) return modules.get(file);
    if (stack.includes(file)) {
      fail(file, "import cycle: " + stack.slice(stack.indexOf(file)).concat(file).join(" -> "));
    }
    stack.push(file);
    const module = inspect(absPath);
    modules.set(file, module);
    for (const entry of module.imports) visit(entry.target);
    stack.pop();
    order.push(module);
    return module;
  }

  visit(resolve(ROOT, ENTRY));
  return { modules, order };
}

/** Turns one module's import clause into plain `__req` lookups. */
function importsToCode(module, entry) {
  const target = idOf(entry.target);
  const known = modulesById.get(target);
  if (!known) fail(module.file, 'cannot resolve "' + entry.specifier + '"');
  const clause = entry.clause;
  if (!clause) return "  __req(" + JSON.stringify(target) + ");";

  const namespace = clause.match(/^\*\s+as\s+([A-Za-z_$][\w$]*)$/);
  if (namespace) {
    return "  var " + namespace[1] + " = __req(" + JSON.stringify(target) + ");";
  }

  const named = clause.match(/^\{([\s\S]*)\}$/);
  if (named) {
    const bindings = [];
    for (const part of named[1].split(",")) {
      const piece = part.trim();
      if (!piece) continue;
      const [from, to] = piece.split(/\s+as\s+/).map((value) => value.trim());
      const local = to || from;
      if (!known.exports.has(from)) {
        fail(module.file, 'imports "' + from + '" from ' + target + " which does not export it");
      }
      bindings.push(local + " = __exports." + from);
    }
    if (!bindings.length) return "  __req(" + JSON.stringify(target) + ");";
    return "  var __exports = __req(" + JSON.stringify(target) + ");\n  var " + bindings.join(",\n      ") + ";";
  }

  const defaultName = clause.match(/^([A-Za-z_$][\w$]*)$/);
  if (defaultName) {
    if (!known.exports.has("default")) fail(module.file, "imports a default export from " + target + " which has none");
    return "  var " + defaultName[1] + " = __req(" + JSON.stringify(target) + ").default;";
  }

  fail(module.file, 'import syntax not supported: "import ' + clause + ' from ..."');
}

/** Strips the module syntax and appends the export assignments. */
function rewrite(module) {
  let body = module.source.replace(IMPORT_STATEMENT, (statement, clause, specifier) => {
    const target = resolve(dirname(module.absPath), specifier);
    return importsToCode(module, { clause: (clause || "").trim(), specifier, target });
  });

  body = body.replace(EXPORT_DECLARATION, (statement, kind, name) => kind + " " + name);
  body = body.replace(EXPORT_LIST, "");

  for (const line of body.split("\n")) {
    if (/^import\s+/.test(line) || /^export\s+/.test(line)) {
      fail(module.file, 'module syntax left over: "' + line.trim().slice(0, 60) + '"');
    }
  }

  const assignments = [...module.exports].map((name) => "  __exp." + name + " = " + name + ";").join("\n");
  return (
    "/* ===== " + module.file + " ===== */\n" +
    "__define(" + JSON.stringify(module.file) + ", function (__mod, __exp, __req) {\n" +
    '  "use strict";\n\n' +
    body.replace(/\s+$/, "") +
    (assignments ? "\n\n" + assignments : "") +
    "\n});\n"
  );
}

const { modules, order } = collect();
const modulesById = modules;

const parts = [];
parts.push(
  "/*!",
  " * جوابات التوقف - app.bundle.js",
  " * ملف مبني آليًا من src/ بواسطة scripts/bundle.mjs - متعدّلوش بإيدك.",
  " * Built: " + new Date().toISOString(),
  " */",
  "(function () {",
  '  "use strict";',
  "",
  "  var __defs = Object.create(null);",
  "  var __loaded = Object.create(null);",
  "",
  "  function __define(name, factory) {",
  "    __defs[name] = factory;",
  "  }",
  "",
  "  function __req(name) {",
  "    var ready = __loaded[name];",
  "    if (ready) return ready.exports;",
  "    var factory = __defs[name];",
  '    if (!factory) throw new Error("bundle: unknown module " + name);',
  "    var record = { exports: {} };",
  "    __loaded[name] = record;",
  "    factory(record, record.exports, __req);",
  "    return record.exports;",
  "  }",
  "",
  "  /* ---- modules, dependencies first ---- */"
);

for (const module of order) parts.push(rewrite(module));

parts.push("", "  /* ---- start ---- */", "  __req(" + JSON.stringify(ENTRY) + ");", "})();", "");

const output = parts.join("\n");
mkdirSync(ROOT, { recursive: true });
writeFileSync(resolve(ROOT, OUTPUT), output, "utf8");

const exported = [...modules.values()].reduce((total, module) => total + module.exports.size, 0);
console.log(
  "bundle: " + order.length + " modules, " + exported + " exports -> " + OUTPUT + " (" + output.length + " bytes)"
);
