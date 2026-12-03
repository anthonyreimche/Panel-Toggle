// The eye button, rendered through a fake host (no DOM, no React): its handlers
// are called directly with event stubs. Run: node --test "test/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { activate } from "../index.js";

function KitButton() {}

function mountEye(props = {}) {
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
  assert.equal(manifest.minAppVersion, "3.2.9");
  assert.equal(manifest.version, "1.1.0");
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
