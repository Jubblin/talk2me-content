// Checks index.json and every pack it lists. No dependencies, so CI only needs Node.
// Mirrors validatePack in the Talk2Me app (src/data/packs.ts); keep the two in step.
import { readFileSync, readdirSync, statSync } from "node:fs";

const COLOURS = [
  "White",
  "Yellow",
  "Green",
  "Blue",
  "Orange",
  "Pink",
  "Purple",
  "Red",
];
const LIMITS = { boards: 50, tilesPerBoard: 120, text: 200, bytes: 256 * 1024 };
const errors = [];
const fail = (where, msg) => errors.push(`${where}: ${msg}`);
const isText = (v) =>
  typeof v === "string" && v.trim() !== "" && v.length <= LIMITS.text;
const isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);

function checkPack(file, entry) {
  if (statSync(file).size > LIMITS.bytes)
    return fail(file, "is larger than 256 KB");
  let p;
  try {
    p = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    return fail(file, `is not valid JSON (${e.message})`);
  }
  if (p.format !== 1) fail(file, "format must be 1");
  for (const k of [
    "id",
    "version",
    "locale",
    "title",
    "licence",
    "homeBoard",
  ]) {
    if (!isText(p[k])) fail(file, `${k} must be text`);
  }
  if (!/^[a-z0-9-]+$/.test(p.id ?? ""))
    fail(file, "id must be lower-case letters, digits and dashes");
  if (file !== `packs/${p.id}.${p.locale}.json`)
    fail(file, "file name must be packs/<id>.<locale>.json");
  for (const k of ["id", "locale", "version"]) {
    if (entry[k] !== p[k]) fail(file, `${k} differs from index.json`);
  }
  if (
    !Array.isArray(p.boards) ||
    p.boards.length === 0 ||
    p.boards.length > LIMITS.boards
  ) {
    return fail(file, `boards must be a list of 1 to ${LIMITS.boards}`);
  }
  const keys = new Set(p.boards.map((b) => b?.key));
  if (keys.size !== p.boards.length) fail(file, "board keys must be unique");
  if (!keys.has(p.homeBoard))
    fail(file, `homeBoard "${p.homeBoard}" is not a board in this pack`);
  p.boards.forEach((b, i) => {
    const at = `${file} boards[${i}]`;
    if (!isObj(b)) return fail(at, "must be an object");
    if (!isText(b.key) || !isText(b.name))
      fail(at, "key and name must be text");
    if (
      b.columns !== undefined &&
      !(Number.isInteger(b.columns) && b.columns >= 1 && b.columns <= 12)
    ) {
      fail(at, "columns must be 1 to 12");
    }
    if (!Array.isArray(b.tiles) || b.tiles.length > LIMITS.tilesPerBoard) {
      return fail(
        at,
        `tiles must be a list of at most ${LIMITS.tilesPerBoard}`,
      );
    }
    b.tiles.forEach((t, j) => {
      const tat = `${at}.tiles[${j}]`;
      if (!isObj(t)) return fail(tat, "must be an object");
      if (!isText(t.label)) fail(tat, "label must be text");
      if (t.speech !== undefined && !isText(t.speech))
        fail(tat, "speech must be text");
      if (t.colour !== undefined && !COLOURS.includes(t.colour))
        fail(tat, `colour must be one of ${COLOURS.join(", ")}`);
      if (
        t.arasaacId !== undefined &&
        !(Number.isInteger(t.arasaacId) && t.arasaacId > 0)
      )
        fail(tat, "arasaacId must be a positive whole number");
      if (t.navigate !== undefined && t.url !== undefined)
        fail(tat, "can't both navigate and open a link");
      if (t.navigate !== undefined && !keys.has(t.navigate))
        fail(tat, `links to missing board "${t.navigate}"`);
      if (t.url !== undefined && !/^https:\/\/\S+$/.test(String(t.url)))
        fail(tat, "url must be an https link");
      for (const k of Object.keys(t)) {
        if (
          ![
            "label",
            "speech",
            "colour",
            "arasaacId",
            "navigate",
            "url",
          ].includes(k)
        )
          fail(tat, `unknown field "${k}"`);
      }
    });
  });
}

const index = JSON.parse(readFileSync("index.json", "utf8"));
if (index.format !== 1 || !Array.isArray(index.packs))
  fail("index.json", "needs format 1 and a packs list");
const listed = new Set();
for (const [i, e] of (index.packs ?? []).entries()) {
  if (!isObj(e) || !isText(e.title) || !isText(e.path)) {
    fail(`index.json packs[${i}]`, "needs title and path");
    continue;
  }
  listed.add(e.path);
  checkPack(e.path, e);
}
for (const f of readdirSync("packs")) {
  if (f.endsWith(".json") && !listed.has(`packs/${f}`))
    fail(`packs/${f}`, "is not listed in index.json");
}

if (errors.length) {
  console.error(`${errors.length} problem(s):\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
console.log(`OK: ${listed.size} pack(s) valid.`);
