import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import useWatch from "../hooks/useWatch";
import type { InternalFormInstance, WatchCallBack } from "../hooks/interface";
import type { NamePath } from "../type";

function makeForm(initial: Record<string, unknown>) {
  let values = initial;
  const listeners = new Set<WatchCallBack>();
  const form = {
    _init: true,
    getFieldsValue: () => values,
    getInternalHooks: () => ({
      registerWatch: (listener: WatchCallBack) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      }
    })
  } as unknown as InternalFormInstance;
  return {
    form, listeners,
    update(next: Record<string, unknown>) {
      values = next;
      listeners.forEach((listener) => listener(values, ""));
    }
  };
}

describe("Form.useWatch subscription lifecycle", () => {
  it("clears a defined initial value when the field is removed before any other update", () => {
    const source = makeForm({ name: "Alice" });
    const { result } = renderHook(() => useWatch("name", source.form));
    expect(result.current).toBe("Alice");
    act(() => source.update({}));
    expect(result.current).toBeUndefined();
  });

  it("switches the watched path and unsubscribes the old form", () => {
    const a = makeForm({ user: { name: "Alice" }, role: "viewer" });
    const b = makeForm({ role: "admin" });
    const { result, rerender, unmount } = renderHook(
      ({ name, form }: { name: NamePath; form: InternalFormInstance }) => useWatch(name, form),
      { initialProps: { name: ["user", "name"] as NamePath, form: a.form } }
    );
    expect(result.current).toBe("Alice");
    rerender({ name: "role", form: a.form });
    expect(result.current).toBe("viewer");
    rerender({ name: "role", form: b.form });
    expect(result.current).toBe("admin");
    expect(a.listeners.size).toBe(0);
    act(() => a.update({ role: "stale" }));
    expect(result.current).toBe("admin");
    act(() => b.update({ role: "editor" }));
    expect(result.current).toBe("editor");
    unmount();
    expect(b.listeners.size).toBe(0);
  });
});
