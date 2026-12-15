import { describe, expect, test } from "vitest";
import { clickOpen, isExternalHref, linkCommands, openFeatures, resolveHref } from "./link";

const page = "https://example.test/app/home";

describe("link", () => {
  test("resolveHref reads an href against the page", () => {
    expect(resolveHref("/title/1", page)).toBe("https://example.test/title/1");
    expect(resolveHref("title/1", page)).toBe("https://example.test/app/title/1");
    expect(resolveHref("https://other.test/x", page)).toBe("https://other.test/x");
    expect(resolveHref("not a url")).toBe("not a url");
  });

  test("isExternalHref: another origin or a scheme of its own leads out; a path stays in", () => {
    expect(isExternalHref("/title/1", page)).toBe(false);
    expect(isExternalHref("https://example.test/a", page)).toBe(false);
    expect(isExternalHref("https://other.test/a", page)).toBe(true);
    expect(isExternalHref("mailto:a@b.test", page)).toBe(true);
    expect(isExternalHref("/title/1")).toBe(false);
    expect(isExternalHref("https://other.test")).toBe(true);
  });

  test("clickOpen: the middle button and Ctrl or Cmd open a tab, Shift a window, a plain click none", () => {
    expect(clickOpen({ button: 1 })).toBe("tab");
    expect(clickOpen({ button: 0, ctrl: true })).toBe("tab");
    expect(clickOpen({ button: 0, meta: true })).toBe("tab");
    expect(clickOpen({ button: 0, shift: true })).toBe("window");
    expect(clickOpen({ button: 0 })).toBeNull();
    expect(clickOpen({ button: 2, ctrl: true })).toBeNull();
    expect(openFeatures("tab")).toBe("noopener");
    expect(openFeatures("window")).toBe("noopener,popup");
  });

  test("linkCommands leaves out what the platform cannot do", () => {
    expect(linkCommands({})).toEqual(["open"]);
    expect(linkCommands({ clipboard: true })).toEqual(["open", "copyLink"]);
    expect(linkCommands({ windows: true, clipboard: true, share: true, text: true })).toEqual(["open", "openTab", "openWindow", "copyLink", "copyText", "share"]);
  });
});
