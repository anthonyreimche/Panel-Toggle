// The eye button, rendered through a fake host (no DOM, no React): its handlers
// are called directly with event stubs. Run: node --test "test/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { activate } from "../index.js";

function KitButton() {}

// Fills `{name}` placeholders the way core does, recording each key asked for.
function i18nStub(messages = {}, asked = new Set()) {
  const t = (key, values) => {
    asked.add(key);
    return (messages[key] ?? key).replace(/\{(\w+)\}/g, (token, name) => (values?.[name] === undefined ? token : String(values[name])));
  };
  return { t, useT: () => t, language: () => "en", useLanguage: () => "en", onChange: () => () => {} };
}

function mountEye(props = {}, i18n = i18nStub()) {
  const calls = [];
  const state = {
    bypassedPanels: {},
    setPanelBypass(id, off) {
      calls.push([id, off]);
      state.bypassedPanels = { ...state.bypassedPanels, [id]: off };
    },
  };
  const useDevelopStore = (select) => select(state);
  useDevelopStore.getState = () => state;
  const react = {
    createElement: (type, elProps, ...children) => ({ type, props: elProps || {}, children }),
    useCallback: (fn) => fn,
    useEffect: () => {},
  };
  let Eye = null;
  activate({
    react,
    ui: { Button: KitButton },
    stores: { useDevelopStore },
    registerPanelHeaderAccessory: (c) => { Eye = c.component; },
    i18n,
  });
  const render = () => Eye({ panelId: "basic", title: "Basic", module: "develop", ...props });
  return { calls, state, render };
}

function key(k, extra = {}) {
  return { key: k, repeat: false, preventDefault() {}, stopPropagation() {}, ...extra };
}

test("Space held previews the panel off, release restores it", () => {
  const { calls, render } = mountEye();
  const button = render();
  button.props.onKeyDown(key(" "));
  assert.deepEqual(calls, [["basic", true]]);
  button.props.onKeyUp(key(" "));
  assert.deepEqual(calls, [["basic", true], ["basic", false]]);
});

test("Enter held previews the panel off; auto-repeat doesn't re-press", () => {
  const { calls, render } = mountEye();
  const button = render();
  button.props.onKeyDown(key("Enter"));
  button.props.onKeyDown(key("Enter", { repeat: true }));
  button.props.onKeyDown(key("Enter", { repeat: true }));
  assert.deepEqual(calls, [["basic", true]]);
  button.props.onKeyUp(key("Enter"));
  assert.deepEqual(calls.at(-1), ["basic", false]);
});

test("other keys leave the panel alone", () => {
  const { calls, render } = mountEye();
  const button = render();
  button.props.onKeyDown(key("a"));
  button.props.onKeyDown(key("Tab"));
  assert.deepEqual(calls, []);
});

test("losing focus mid-hold restores the panel", () => {
  const { calls, render } = mountEye();
  const button = render();
  button.props.onKeyDown(key(" "));
  button.props.onBlur({});
  assert.deepEqual(calls.at(-1), ["basic", false]);
});

test("the eye is the kit's header icon button, as the dock header's Pin", () => {
  const { render } = mountEye();
  const button = render();
  assert.equal(button.type, KitButton);
  assert.equal(button.props.size, "icon");
  assert.equal(button.props.variant, "header");
  assert.equal(button.props.active, undefined);
  assert.equal(button.props.style.color, undefined);
  assert.equal(button.props.style.background, undefined);
});

test("the held icon stays at primary text rather than the accent fill", () => {
  const { state, render } = mountEye();
  state.bypassedPanels = { basic: true };
  const button = render();
  assert.equal(button.props["aria-pressed"], true);
  assert.equal(button.props.active, undefined);
  assert.equal(button.props.style.color, "var(--color-text-primary)");
});

test("the manifest asks for the Safelight that has the header icon button", () => {
  const manifest = JSON.parse(readFileSync(new URL("../safelight.json", import.meta.url), "utf8"));
  assert.equal(manifest.minAppVersion, "3.2.11");
  assert.equal(manifest.version, "1.3.0");
});

test("the eye opts out of bare-key shortcuts so a held Space doesn't also toggle canvas zoom", () => {
  const { render } = mountEye();
  const button = render();
  assert.equal(button.props["data-keyboard-capture"], "");
});

function pointer(button, extra = {}) {
  return {
    button,
    pointerId: 1,
    currentTarget: { setPointerCapture() {}, releasePointerCapture() {} },
    preventDefault() {},
    stopPropagation() {},
    ...extra,
  };
}

test("a primary press previews the panel off", () => {
  const { calls, render } = mountEye();
  render().props.onPointerDown(pointer(0));
  assert.deepEqual(calls, [["basic", true]]);
});

test("a right or middle press leaves the panel on and lets the header's menu open", () => {
  const { calls, render } = mountEye();
  const button = render();
  let stopped = false;
  const stop = { stopPropagation() { stopped = true; } };
  button.props.onPointerDown(pointer(2, stop));
  button.props.onPointerDown(pointer(1, stop));
  assert.deepEqual(calls, []);
  assert.equal(stopped, false);
  let ctxStopped = false;
  button.props.onContextMenu({ preventDefault() {}, stopPropagation() { ctxStopped = true; } });
  assert.equal(ctxStopped, false);
});

// A tone mapper's panel previews off by drawing with another tone mapper, which
// can look stronger than the edit; the tooltip says which, so it isn't taken
// for a before view (SafeLight #375).
test("on a tone mapper's panel the tooltip names the tone mapper the eye shows", () => {
  const { render } = mountEye({ title: "3D Colorimetric Film", offTransform: "Built-in" });
  const label = render().props.title;
  assert.match(label, /3D Colorimetric Film/);
  assert.match(label, /Built-in tone mapper/);
});

test("elsewhere, and on builds that don't say, the tooltip is the plain one", () => {
  assert.equal(mountEye({ offTransform: null }).render().props.title, "Hold to preview “Basic” off");
  assert.equal(mountEye().render().props.title, "Hold to preview “Basic” off");
});
