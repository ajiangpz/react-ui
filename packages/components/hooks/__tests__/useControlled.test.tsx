import { act, renderHook } from "@testing-library/react";
import { vi } from "vitest";
import useControlled from "../useControlled";

type BooleanProps = {
  value?: boolean;
  defaultValue?: boolean;
};

describe("useControlled", () => {
  it("preserves falsy values from defaultOptions", () => {
    const props: BooleanProps = { defaultValue: true };

    const { result } = renderHook(() =>
      useControlled<[], BooleanProps, "value">(props, "value", undefined, {
        defaultValue: false
      })
    );

    expect(result.current[0]).toBe(false);
  });

  it("updates internal state and calls onChange in uncontrolled mode", () => {
    const props: BooleanProps = { defaultValue: false };
    const onChange = vi.fn();

    const { result } = renderHook(() => useControlled<[], BooleanProps, "value">(props, "value", onChange));

    act(() => {
      result.current[1](true);
    });

    expect(result.current[0]).toBe(true);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("keeps the prop value as the source of truth in controlled mode", () => {
    const props: BooleanProps = { value: false, defaultValue: true };
    const onChange = vi.fn();

    const { result } = renderHook(() => useControlled<[], BooleanProps, "value">(props, "value", onChange));

    act(() => {
      result.current[1](true);
    });

    expect(result.current[0]).toBe(false);
    expect(onChange).toHaveBeenCalledWith(true);
  });
});

describe("useControlled interview regression boundaries", () => {
  it("preserves zero and an empty string in default options", () => {
    type NumberProps = { value?: number; defaultValue?: number };
    type StringProps = { value?: string; defaultValue?: string };
    const number = renderHook(() => useControlled<[], NumberProps, "value">({ defaultValue: 42 }, "value", undefined, { defaultValue: 0 }));
    const string = renderHook(() => useControlled<[], StringProps, "value">({ defaultValue: "fallback" }, "value", undefined, { defaultValue: "" }));
    expect(number.result.current[0]).toBe(0);
    expect(string.result.current[0]).toBe("");
  });

  it("reflects external controlled prop changes and preserves additional callback args", () => {
    type Props = { value: number; defaultValue?: number };
    const onChange = vi.fn();
    const { result, rerender } = renderHook(
      (props: Props) => useControlled<[string], Props, "value">(props, "value", onChange),
      { initialProps: { value: 2 } }
    );
    act(() => result.current[1](0, "user"));
    expect(result.current[0]).toBe(2);
    expect(onChange).toHaveBeenCalledWith(0, "user");
    rerender({ value: 0 });
    expect(result.current[0]).toBe(0);
  });

  it("does not reset uncontrolled state when defaultValue is rerendered", () => {
    type Props = { value?: string; defaultValue?: string };
    const { result, rerender } = renderHook(
      (props: Props) => useControlled<[], Props, "value">(props, "value"),
      { initialProps: { defaultValue: "initial" } }
    );
    act(() => result.current[1](""));
    rerender({ defaultValue: "new default" });
    expect(result.current[0]).toBe("");
  });
});
