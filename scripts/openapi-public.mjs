/**
 * Derive the public OpenAPI document from the snapshot.
 *
 * `openapi/pl4m.json` is a snapshot of the write service's contract; what is in
 * it is in `openapi/SOURCE.md`. This script is the only thing between it and the
 * generated reference, so every difference between the two is one reviewable
 * transform:
 *
 *   1. drop the operations `openapi/public.config.mjs` names, with a reason;
 *   2. add the production server, the tag descriptions and the bearer scheme
 *      the snapshot lacks;
 *   3. set the contact address, because the contract still carries an old one;
 *   4. move the operations whose group name collides with a route on this site;
 *   5. prune the schemas no published operation reaches;
 *   6. remove the fields and enum values of a switched-off feature, which
 *      `withheldNames` in the config lists, from every schema;
 *   7. replace or drop the descriptions `openapi/descriptions.config.mjs` and
 *      its guards name.
 *
 * It then refuses to write a document that still contains an email address at
 * a retired domain, or any of the names step 6 withholds. The output is gitignored, so `scripts/emailcheck.sh`, which
 * reads tracked files, never sees it: this is the check that covers it.
 *
 * It prints what it kept and what it dropped. That output is the point: a
 * contract refresh that adds an endpoint adds it to the public reference
 * unless the exclusion list says otherwise, and this is where that becomes
 * visible.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  contactEmail,
  exclude,
  noCredential,
  regroup,
  securitySchemes,
  servers,
  tags,
  withheldNames,
} from "../openapi/public.config.mjs";
import { descriptions, guards } from "../openapi/descriptions.config.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = join(root, "openapi", "pl4m.json");
const TARGET = join(root, "openapi", "pl4m.public.json");

const METHODS = ["get", "put", "post", "delete", "patch", "options", "head", "trace"];

const upper = (method) => method.toUpperCase();

/** `*` matches exactly one path segment, and nothing else is special. */
function matches(pattern, path) {
  const left = pattern.split("/");
  const right = path.split("/");
  if (left.length !== right.length) return false;
  return left.every((segment, index) => segment === "*" || segment === right[index]);
}

const document = JSON.parse(readFileSync(SOURCE, "utf8"));

const kept = [];
const dropped = [];
const unused = new Set(exclude.map((rule) => rule.path));
const paths = {};

for (const [path, item] of Object.entries(document.paths)) {
  const rules = exclude.filter((candidate) => matches(candidate.path, path));
  const present = METHODS.filter((method) => method in item);

  const withheld = new Set();
  for (const rule of rules) {
    const targets = rule.methods ?? METHODS;
    const hit = present.filter((method) => targets.includes(method));
    if (hit.length === 0) continue;
    unused.delete(rule.path);
    for (const method of hit) withheld.add(method);
    dropped.push({ path, operations: hit.map(upper), reason: rule.reason });
  }

  const remaining = present.filter((method) => !withheld.has(method));
  if (remaining.length === 0) continue;

  kept.push({ path, operations: remaining.map(upper) });
  // Rebuilt rather than mutated, so a partially withheld path keeps its
  // parameters, summary and anything else the path item carries.
  paths[path] = Object.fromEntries(
    Object.entries(item).filter(([key]) => !withheld.has(key)),
  );
}

document.paths = paths;
document.servers = servers;
document.tags = tags;
document.info.contact = { ...document.info.contact, email: contactEmail };

// An operation's group decides which reference page it lands on, and a page's
// path is the group's name — so a group whose name is already a route on this
// site has to be filed under another. `regroup` in the config says which and
// why; a rule that moves nothing fails the build like a stale exclusion.
for (const rule of regroup) {
  let moved = 0;
  for (const item of Object.values(document.paths)) {
    for (const operation of Object.values(item)) {
      if (!Array.isArray(operation?.tags)) continue;
      if (!operation.tags.includes(rule.from)) continue;
      operation.tags = operation.tags.map((tag) => (tag === rule.from ? rule.to : tag));
      moved += 1;
    }
  }
  if (moved === 0) {
    console.error(`\nopenapi: the regroup rule ${rule.from} -> ${rule.to} moved no operation.`);
    process.exit(1);
  }
  console.log(`openapi: ${moved} operation(s) regrouped ${rule.from} -> ${rule.to}`);
}

// Withholding a path leaves its schemas behind, and those schemas carry the
// descriptions of a surface this document no longer has — the upload flow, the
// custom-hostname states, the viewer-token formats. Reachability is computed
// from the paths that survived, so dropping an endpoint drops its vocabulary
// with it.
const reachable = new Set();
(function visit(node) {
  if (Array.isArray(node)) return node.forEach(visit);
  if (node === null || typeof node !== "object") return;
  for (const [key, value] of Object.entries(node)) {
    if (key === "$ref" && typeof value === "string") {
      const name = value.replace("#/components/schemas/", "");
      if (name !== value && !reachable.has(name)) {
        reachable.add(name);
        visit(document.components.schemas[name]);
      }
      continue;
    }
    visit(value);
  }
})(document.paths);

const schemas = Object.fromEntries(
  Object.entries(document.components.schemas ?? {}).filter(([name]) => reachable.has(name)),
);
const prunedSchemas = Object.keys(document.components.schemas ?? {}).filter(
  (name) => !reachable.has(name),
);
document.components = {
  ...document.components,
  schemas,
  securitySchemes: { ...document.components?.securitySchemes, ...securitySchemes },
};
// Applied document-wide rather than per operation: every endpoint here needs a
// credential, except the ones `noCredential` lists, and the two that resolve differently (a session JWT instead of a
// personal token) still need this header.
document.security = [{ bearerAuth: [] }];
for (const path of noCredential) {
  const item = document.paths[path];
  if (item === undefined) {
    console.error(`\nopenapi: noCredential names ${path}, which is not in the public document.`);
    process.exit(1);
  }
  for (const method of METHODS) if (method in item) item[method].security = [];
}

// --- the names of a switched-off feature ---------------------------------
//
// After the pruning, so a rule that only matched a withheld operation's own
// schema counts as matching nothing.
const removedNames = new Map(
  [...withheldNames.fields, ...withheldNames.enumValues].map((name) => [name, 0]),
);

function without(list, names) {
  return list.filter((entry) => {
    if (!names.includes(entry)) return true;
    removedNames.set(entry, removedNames.get(entry) + 1);
    return false;
  });
}

(function strip(node) {
  if (Array.isArray(node)) return node.forEach(strip);
  if (node === null || typeof node !== "object") return;
  if (node.properties !== null && typeof node.properties === "object") {
    for (const name of withheldNames.fields) {
      if (!Object.hasOwn(node.properties, name)) continue;
      delete node.properties[name];
      removedNames.set(name, removedNames.get(name) + 1);
    }
  }
  if (Array.isArray(node.required)) node.required = without(node.required, withheldNames.fields);
  if (Array.isArray(node.enum)) node.enum = without(node.enum, withheldNames.enumValues);
  Object.values(node).forEach(strip);
})(document);

for (const [name, times] of removedNames) {
  if (times === 0) {
    console.error(`\nopenapi: the withheld name ${name} is not in the public document.`);
    console.error(`Remove it from withheldNames in openapi/public.config.mjs.`);
    process.exit(1);
  }
  console.log(`openapi: ${name} removed in ${times} place(s)`);
}

// --- the prose pass ------------------------------------------------------
//
// Walked after the structural edits, so a description belonging to a withheld
// endpoint or a pruned schema is never considered at all.
const replaced = [];
const removed = [];
const unusedDescriptions = new Set(Object.keys(descriptions));

function trips(text) {
  return guards.find((guard) => guard.pattern.test(text));
}

function scrub(node, pointer) {
  if (Array.isArray(node)) {
    node.forEach((item, index) => scrub(item, `${pointer}[${index}]`));
    return;
  }
  if (node === null || typeof node !== "object") return;

  for (const [key, value] of Object.entries(node)) {
    const here = `${pointer}/${key}`;
    if ((key === "description" || key === "summary") && typeof value === "string") {
      const guard = trips(value);
      const replacement = descriptions[here];
      // A clean description stands unless this repo replaces it — which it does
      // only where the generated text is wrong about what the service does.
      if (!guard && replacement === undefined) continue;

      if (replacement === undefined) {
        // A summary has nowhere to fall back to — it is the operation's name in
        // the sidebar — so a leaky one is a build failure rather than a drop.
        if (key === "summary") {
          console.error(`\nopenapi: summary at ${here} ${guard.why}, and a summary cannot be dropped.`);
          console.error(`  ${value}`);
          process.exit(1);
        }
        delete node[key];
        removed.push({ pointer: here, why: guard.why });
        continue;
      }

      unusedDescriptions.delete(here);
      const leak = trips(replacement);
      if (leak) {
        console.error(`\nopenapi: the replacement for ${here} ${leak.why}:`);
        console.error(`  ${replacement}`);
        process.exit(1);
      }
      node[key] = replacement;
      replaced.push(here);
      continue;
    }
    scrub(value, here);
  }
}

scrub(document, "");

console.log(
  `openapi: ${replaced.length} descriptions replaced, ${removed.length} dropped with no replacement`,
);
for (const entry of removed) console.log(`  - ${entry.pointer} (${entry.why})`);

if (unusedDescriptions.size > 0) {
  console.error(
    `\nopenapi: these replacements matched nothing in the public document:\n` +
      [...unusedDescriptions].map((pointer) => `  - ${pointer}`).join("\n") +
      `\nThe contract moved. See openapi/descriptions.config.mjs.`,
  );
  process.exit(1);
}

const output = `${JSON.stringify(document, null, 2)}\n`;

// The same pattern as scripts/emailcheck.sh, `%40` being an `@` in a URL. It
// runs over the whole document, not just the contact field, because a contract
// refresh can carry an address in any description or example.
const retiredAddress = /(@|%40)([a-z0-9-]+\.)*(atitan\.tech|pl4m\.com)/i;
const retired = output.split("\n").filter((line) => retiredAddress.test(line));
if (retired.length > 0) {
  console.error(`\nopenapi: the public document contains an email address at a retired domain:`);
  for (const line of retired) console.error(`  ${line.trim().slice(0, 200)}`);
  console.error(`Fix it in openapi/public.config.mjs or openapi/descriptions.config.mjs.`);
  process.exit(1);
}

// The whole document again, because a refresh can bring one of these names back
// in a place the rule above does not reach, such as a description.
const leaked = Object.values(withheldNames)
  .flat()
  .filter((name) => output.includes(name));
if (leaked.length > 0) {
  console.error(`\nopenapi: the public document still contains: ${leaked.join(", ")}`);
  console.error(`See withheldNames in openapi/public.config.mjs.`);
  process.exit(1);
}

writeFileSync(TARGET, output);

const count = (entries) => entries.reduce((total, entry) => total + entry.operations.length, 0);

console.log(`openapi: ${kept.length} paths / ${count(kept)} operations published`);
console.log(
  `openapi: ${Object.keys(schemas).length} schemas kept, ${prunedSchemas.length} unreachable and pruned`,
);
console.log(`openapi: ${dropped.length} paths / ${count(dropped)} operations withheld`);
for (const entry of dropped.sort((a, b) => a.path.localeCompare(b.path))) {
  console.log(`  - ${entry.operations.join(" ")} ${entry.path}`);
}

// A rule that matches nothing is either a typo or an endpoint the service has
// since removed. Either way it is a lie about the public surface, so it fails
// the build rather than sitting in the list looking load-bearing.
if (unused.size > 0) {
  console.error(
    `\nopenapi: these exclusion rules matched no path in the snapshot:\n` +
      [...unused].map((path) => `  - ${path}`).join("\n") +
      `\nRemove them, or fix the pattern. See openapi/public.config.mjs.`,
  );
  process.exit(1);
}

console.log(`openapi: wrote ${TARGET.replace(`${root}/`, "")}`);
