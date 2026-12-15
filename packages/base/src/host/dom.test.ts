import { afterEach, expect, test, vi } from "vitest";
import { isEditingText, isExternalTarget, openTextInput } from "./dom";

const origDocument = globalThis.document;

afterEach(() => {
  Object.defineProperty(globalThis, "document", { value: origDocument, configurable: true, writable: true });
});

test("isExternalTarget respects boolean, selector, function filters and never ignores tv-ui's hidden text input", () => {
  const canvas = { tagName: "CANVAS", hasAttribute: () => false, closest: () => null } as unknown as EventTarget;
  const body = { tagName: "BODY", hasAttribute: () => false, closest: () => null } as unknown as EventTarget;
  const editor = {
    tagName: "DIV",
    hasAttribute: () => false,
    closest: (sel: string) => (sel === "[data-tv-ui-ignore]" || sel === ".code-pane" ? {} : null),
  } as unknown as EventTarget;
  const hiddenInput = {
    tagName: "INPUT",
    hasAttribute: (name: string) => name === "data-tv-ui-text-input",
    closest: () => null,
  } as unknown as EventTarget;

  expect(isExternalTarget(canvas, true)).toBe(false);
  expect(isExternalTarget(body, true)).toBe(false);
  expect(isExternalTarget(hiddenInput, true)).toBe(false);
  expect(isExternalTarget(editor, true)).toBe(true);
  expect(isExternalTarget(editor, ".code-pane")).toBe(true);
  expect(isExternalTarget(canvas, ".code-pane")).toBe(false);
  expect(isExternalTarget(editor, (t) => t === editor)).toBe(true);
});

test("openTextInput positions hidden input at mapped IME rect and tracks isEditingText", () => {
  const attrs = new Map<string, string>();
  const style: Record<string, string> = {};
  const fakeEl = {
    style,
    value: "",
    type: "",
    readOnly: false,
    setAttribute: (k: string, v: string) => attrs.set(k, v),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    focus: vi.fn(),
    blur: vi.fn(),
    remove: vi.fn(),
    setSelectionRange: vi.fn(),
  };
  Object.defineProperty(globalThis, "document", {
    value: {
      activeElement: null,
      body: { appendChild: vi.fn() },
      createElement: () => fakeEl,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    },
    configurable: true,
    writable: true,
  });

  expect(isEditingText()).toBe(false);
  const handle = openTextInput(
    {
      value: "hi",
      selectionStart: 2,
      selectionEnd: 2,
      rect: { x: 100, y: 200, width: 2, height: 24 },
      onInput: vi.fn(),
    },
    (r) => ({ x: r.x * 0.5 + 10, y: r.y * 0.5 + 20, width: r.width * 0.5, height: r.height * 0.5 }),
  );
  expect(handle).not.toBeNull();
  expect(isEditingText()).toBe(true);
  expect(style.left).toBe("60px");
  expect(style.top).toBe("120px");
  expect(style.height).toBe("12px");
  expect(attrs.has("data-tv-ui-text-input")).toBe(true);

  handle!.update("hello", 5, 5, { rect: { x: 300, y: 400, width: 2, height: 24 } });
  expect(style.left).toBe("160px");
  expect(style.top).toBe("220px");

  handle!.close();
  expect(isEditingText()).toBe(false);
});
