// The eye button, rendered through a fake host (no DOM, no React): its handlers
// are called directly with event stubs. Run: node --test "test/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { activate } from "../index.js";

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

test("the held icon keeps a readable colour, not the muted text token", () => {
  const { state, render } = mountEye();
  state.bypassedPanels = { basic: true };
  const button = render();
  assert.equal(button.props["aria-pressed"], true);
  assert.notEqual(button.props.style.color, "var(--color-text-muted)");
  assert.match(button.props.style.color, /--color-text-(primary|secondary)/);
});
