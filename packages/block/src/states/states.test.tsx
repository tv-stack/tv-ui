import { afterEach, expect, test, vi } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { Button, List } from "@tv-ui/component";
import { EmptyState, ErrorState, LoadingState } from ".";

afterEach(() => vi.useRealTimers());

test("EmptyState: title, message and a focused action", async () => {
  const onAction = vi.fn();
  const { root, host } = await mount(() => <EmptyState title="Your list is empty" message="Add titles to watch later." actionLabel="Browse" onAction={onAction} />);
  await Promise.resolve();
  const texts = [...root.walk()].filter((n) => n.kind === "text").map((n) => n.text);
  expect(texts).toEqual(["Your list is empty", "Add titles to watch later.", "Browse"]);
  host.key("enter");
  expect(onAction).toHaveBeenCalledOnce();
});

test("ErrorState: announced; Retry has focus, Back beside it", async () => {
  const onRetry = vi.fn();
  const onBack = vi.fn();
  const { host } = await mount(() => <ErrorState message="Check your connection." code="Error 1042" onRetry={onRetry} onBack={onBack} />);
  await Promise.resolve();
  expect(host.spoken).toEqual(["Something went wrong. Check your connection."]);
  expect(host.focused()!.label).toBe("Try again");
  host.key("enter");
  expect(onRetry).toHaveBeenCalledOnce();
  host.key("right");
  expect(host.focused()!.label).toBe("Go back");
  host.key("enter");
  expect(onBack).toHaveBeenCalledOnce();
});

test("autofocus={false}: the buttons wait for the focus to come to them", async () => {
  const { host } = await mount(() => (
    <List orientation="vertical">
      <Button autofocus>Menu</Button>
      <ErrorState autofocus={false} onBack={() => {}} />
      <ErrorState autofocus={false} onRetry={() => {}} />
      <EmptyState autofocus={false} title="Your list is empty" actionLabel="Browse" />
    </List>
  ));
  await Promise.resolve();
  expect(host.focused()!.label).toBe("Menu");
  host.key("down");
  expect(host.focused()!.label).toBe("Go back");
});

test("LoadingState: skeleton cards that pulse, announced once; pulse={false} keeps still", async () => {
  vi.useFakeTimers();
  const { root, host, dispose } = await mount(() => <LoadingState layout="grid" rows={2} count={3} />);
  expect(host.spoken).toEqual(["Loading"]);
  const rows = root.children.slice(1);
  expect(rows.map((r) => r.children.length)).toEqual([3, 3]);
  expect(root.get("alpha")).toBe(1);
  vi.advanceTimersByTime(800);
  await Promise.resolve();
  expect(root.get("alpha")).toBe(0.5);
  dispose();
  const still = await mount(() => <LoadingState pulse={false} />);
  expect(still.root.props.transition).toBeUndefined();
});
