// Copies shared code from the site this template came from. Used by
// .github/workflows/sync-shared-code.yml.
//
//   node .github/scripts/sync-shared-code.mjs <source folder> <template folder>
//
// Only code is copied. Text, projects, photos, guides, index.html and workflows
// are never touched. If any copied code contains something personal from the
// source site, nothing is written and the script fails.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, appendFileSync } from "node:fs";
import { dirname, join } from "node:path";

const [source, target] = process.argv.slice(2);
if (!source || !target) throw new Error("Usage: sync-shared-code.mjs <source> <template>");

const CONTENT = new Set(["src/data/site.ts", "src/data/projects.ts"]);
const isShared = (path) =>
  !CONTENT.has(path) &&
  !path.startsWith("src/media/") &&
  (/^src\/.+\.(ts|tsx|css)$/.test(path) ||
    /^scripts\/.+\.mjs$/.test(path) ||
    /^(vite\.config\.ts|tsconfig(\.\w+)?\.json)$/.test(path));

const list = (root, folder = "") =>
  readdirSync(join(root, folder), { withFileTypes: true }).flatMap((entry) => {
    const path = folder ? `${folder}/${entry.name}` : entry.name;
    if (["node_modules", "dist", ".git"].includes(entry.name)) return [];
    return entry.isDirectory() ? list(root, path) : [path];
  });

const read = (root, path) => readFileSync(join(root, path), "utf8").replaceAll("\r\n", "\n");

// Words that must never reach the template, taken from the source site itself so
// that they do not have to be written down here.
function personalTerms() {
  const site = read(source, "src/data/site.ts");
  const projects = read(source, "src/data/projects.ts");
  const strings = (text, key) => [...text.matchAll(new RegExp(`\\b${key}:\\s*"([^"]+)"`, "g"))].map((m) => m[1]);
  const name = strings(site, "name")[0];
  if (!name) throw new Error("Could not read the owner's name from the source site, so nothing was copied.");
  const contacts = [...strings(site, "email"), ...strings(site, "value"), ...strings(site, "href")];
  const terms = [
    name,
    ...name.split(/\s+/),
    ...contacts,
    ...contacts.flatMap((contact) => contact.split(/[/@:]+/)),
    ...strings(projects, "slug"),
    ...(process.env.SOURCE_REPO ?? "").split("/"),
  ];
  const common = /^(https?|mailto|tel|www\..*|in|linkedin|instagram|github|[\w-]+\.(com|org|net|io))$/i;
  return [...new Set(terms.map((term) => term.trim().toLowerCase()))].filter((term) => term.length >= 4 && !common.test(term));
}

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const words = new RegExp(`(?<![a-z])(${personalTerms().map(escape).join("|")})(?![a-z])`, "i");
// Also look inside joined names, such as "SmithCard" or "smithCard".
const personal = { test: (text) => words.test(text) || words.test(text.replace(/([a-z\d])([A-Z])/g, "$1 $2")) };
const contactDetail = /[\w.+-]+@[\w-]+\.[a-z]{2,}|\+?\d[\d ().-]{8,}\d/i;

const sourceFiles = list(source).filter(isShared);
const targetFiles = list(target).filter(isShared);
const changes = [];
const notCopied = [];

for (const path of sourceFiles) {
  const exists = existsSync(join(target, path));
  // A new file in src/data may hold content rather than code, so a person decides.
  if (!exists && path.startsWith("src/data/")) { notCopied.push(path); continue; }
  const text = read(source, path);
  if (exists && read(target, path) === text) continue;
  changes.push({ path, text, kind: exists ? "Changed" : "Added" });
}
for (const path of targetFiles) if (!sourceFiles.includes(path)) changes.push({ path, kind: "Removed" });

// Packages and commands are shared; the template keeps its own name and details.
const sourcePackage = JSON.parse(read(source, "package.json"));
const targetPackage = JSON.parse(read(target, "package.json"));
const merged = { ...targetPackage };
for (const key of ["scripts", "dependencies", "devDependencies"]) merged[key] = sourcePackage[key];
const packagesChanged = JSON.stringify(merged) !== JSON.stringify(targetPackage);
if (packagesChanged) changes.push({ path: "package.json", text: `${JSON.stringify(merged, null, 2)}\n`, kind: "Changed" });

// The log is public, so say where a problem is but never repeat the words found.
const problems = changes.flatMap(({ path, text = "" }) => [
  ...(personal.test(path) ? ["- a file name"] : []),
  ...text.split("\n").flatMap((line, index) => (personal.test(line) || contactDetail.test(line) ? [`- ${personal.test(path) ? "a file" : path}, line ${index + 1}`] : [])),
]);
if (problems.length) {
  console.error(`Stopped: the shared code may contain personal information. Nothing was copied.\n${problems.join("\n")}`);
  process.exit(1);
}

for (const { path, text, kind } of changes) {
  const file = join(target, path);
  if (kind === "Removed") { rmSync(file); continue; }
  const crlf = existsSync(file) && readFileSync(file, "utf8").includes("\r\n");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, crlf ? text.replaceAll("\n", "\r\n") : text);
}

const summary = [
  "Shared code from the original site. Text, projects and photos are never copied.",
  "",
  ...changes.map(({ path, kind }) => `- ${kind}: \`${path}\``),
  ...(notCopied.length ? ["", `${notCopied.length} new file(s) in \`src/data\` were not copied, because they may hold personal content. Check them by hand.`] : []),
].join("\n");
console.log(changes.length ? summary : "The template already has the latest shared code.");
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changes.length > 0}\npackages=${packagesChanged}\n`);
if (process.env.SUMMARY_FILE) writeFileSync(process.env.SUMMARY_FILE, `${summary}\n`);
