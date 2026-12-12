// Panel Toggle in the interface's language (Safelight 3.2.11, #326). The eye's
// tooltip is keyed by its English text and read through api.i18n; the
// manifest's name Safelight translates under the same key. Every locale file
// translates every key the eye shows, in each of its states, and every text in
// index.js it asks api.i18n for. Run: node --test "test/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { activate } from "../index.js";

const manifest = JSON.parse(readFileSync(new URL("../safelight.json", import.meta.url), "utf8"));
const locale = (code) => JSON.parse(readFileSync(new URL(`../locales/${code}.json`, import.meta.url), "utf8"));
const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

function eye({ messages = {}, held = false, ...props } = {}) {
  const asked = new Set();
  const t = (key, values) => {
    asked.add(key);
    return (messages[key] ?? key).replace(/\{(\w+)\}/g, (token, name) => (values?.[name] === undefined ? token : String(values[name])));
  };
  const state = { bypassedPanels: { basic: held }, setPanelBypass() {} };
  const useDevelopStore = (select) => select(state);
  useDevelopStore.getState = () => state;
  let Eye = null;
  activate({
    react: { createElement: (type, p, ...children) => ({ type, props: p || {}, children }), useCallback: (fn) => fn, useEffect: () => {} },
    ui: { Button() {} },
    stores: { useDevelopStore },
    i18n: { t, useT: () => t, language: () => "en", useLanguage: () => "en", onChange: () => () => {} },
    registerPanelHeaderAccessory: (c) => { Eye = c.component; },
  });
  const button = Eye({ panelId: "basic", title: "Basic", module: "develop", ...props });
  return { button, asked };
}

function shownKeys() {
  const keys = new Set([manifest.name]);
  for (const held of [false, true]) {
    for (const offTransform of [undefined, "Built-in"]) {
      for (const k of eye({ held, offTransform }).asked) keys.add(k);
    }
  }
  return keys;
}

test("declares the languages it ships, and needs the Safelight that reads them", () => {
  const files = readdirSync(new URL("../locales/", import.meta.url)).map((f) => f.replace(/\.json$/, "")).sort();
  assert.deepEqual([...manifest.languages.available].sort(), files);
  assert.equal(manifest.minAppVersion, "3.2.11");
});

test("every text in index.js it translates is one the eye asks for", () => {
  const source = readFileSync(new URL("../index.js", import.meta.url), "utf8");
  const literals = [...source.matchAll(/\bt\("((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);
  assert.equal(literals.length, 4);
  const keys = shownKeys();
  for (const l of literals) assert.ok(keys.has(l), l);
});

test("translates every key it shows, in every language, with the same placeholders", () => {
  const keys = [...shownKeys()].sort();
  for (const code of manifest.languages.available) {
    const table = locale(code);
    assert.deepEqual(keys.filter((k) => !(k in table)), [], `${code} is missing`);
    assert.deepEqual(Object.keys(table).filter((k) => !keys.includes(k)), [], `${code} has unused`);
    for (const k of keys) assert.deepEqual(placeholders(table[k]), placeholders(k), `${code} ${k}`);
  }
});

test("names the eye in the language in use", () => {
  const de = locale("de");
  const { button } = eye({ messages: de, title: "Grundeinstellungen" });
  assert.equal(button.props.title, "Gedrückt halten für eine Vorschau ohne „Grundeinstellungen“");
  assert.equal(button.props["aria-label"], button.props.title);
  const held = eye({ messages: locale("zh-Hant"), held: true, title: "基本", offTransform: "AgX" }).button;
  assert.equal(held.props.title, "正在預覽以 AgX 色調映射取代「基本」的效果——放開即可還原");
});
