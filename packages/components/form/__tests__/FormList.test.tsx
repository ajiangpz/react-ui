import React, { useContext, useMemo } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import FormContext, { useFormContext } from "../FormContext";
import type { FormItemInstance } from "../FormItem";
import FormList from "../FormList";
import type { InternalFormInstance } from "../hooks/interface";
import type { NamePath } from "../type";

function Harness({ children }: React.PropsWithChildren) {
  const defaults = useContext(FormContext);
  const form = useMemo(() => ({ store: {} }) as InternalFormInstance, []);
  const formMapRef = useMemo(() => ({ current: new Map<NamePath, React.RefObject<FormItemInstance>>() }), []);
  return <FormContext.Provider value={{ ...defaults, form, formMapRef }}>{children}</FormContext.Provider>;
}

function List({ name, children }: React.PropsWithChildren<{ name: string }>) {
  const { formMapRef } = useFormContext();
  return (
    <FormList name={name} initialData={[{}, {}]}>
      {(fields, operation) => (
        <section>
          <output data-testid={name + "-keys"}>{fields.map((field) => field.key).join(",")}</output>
          <button onClick={() => operation.add({}, 0)} data-testid={name + "-add"}>Add</button>
          <button onClick={() => operation.remove(0)} data-testid={name + "-remove"}>Remove</button>
          <button onClick={() => operation.move(0, 1)} data-testid={name + "-move"}>Move</button>
          <button onClick={() => formMapRef.current.get(name)?.current?.resetField?.("initial")} data-testid={name + "-reset"}>Reset</button>
          <button onClick={() => formMapRef.current.get(name)?.current?.resetField?.("empty")} data-testid={name + "-clear"}>Clear</button>
          <button onClick={() => formMapRef.current.get(name)?.current?.setValue?.([{}, {}], {})} data-testid={name + "-set-value"}>Set value</button>
          <button onClick={() => formMapRef.current.get(name)?.current?.setField?.({ value: [{}] }, {})} data-testid={name + "-set-field"}>Set field</button>
          {children}
        </section>
      )}
    </FormList>
  );
}

function keys(name: string) {
  return screen.getByTestId(name + "-keys").textContent;
}

async function click(name: string, operation: string) {
  await act(async () => {
    fireEvent.click(screen.getByTestId(name + "-" + operation));
  });
}

describe("FormList field keys", () => {
  it("allocates deterministic, independent keys in StrictMode (including nested lists)", async () => {
    render(
      <React.StrictMode>
        <Harness>
          <List name="first"><List name="nested" /></List>
          <List name="second" />
        </Harness>
      </React.StrictMode>
    );

    expect(keys("first")).toBe("1,2");
    expect(keys("nested")).toBe("1,2");
    expect(keys("second")).toBe("1,2");
    await click("first", "add");
    expect(keys("first")).toBe("3,1,2");
    expect(keys("nested")).toBe("1,2");
    expect(keys("second")).toBe("1,2");
    await click("nested", "add");
    expect(keys("nested")).toBe("3,1,2");
    expect(keys("first")).toBe("3,1,2");
  });

  it("retains existing keys during insertion, removal and movement without reusing removed keys", async () => {
    render(<Harness><List name="rows" /></Harness>);

    await click("rows", "add");
    expect(keys("rows")).toBe("3,1,2");
    await click("rows", "remove");
    expect(keys("rows")).toBe("1,2");
    await click("rows", "add");
    expect(keys("rows")).toBe("4,1,2");
    await click("rows", "move");
    expect(keys("rows")).toBe("1,4,2");
  });

  it("allocates fresh keys for reset, external updates and additions after clearing", async () => {
    render(<Harness><List name="rows" /></Harness>);

    await click("rows", "reset");
    expect(keys("rows")).toBe("3,4");
    await click("rows", "set-value");
    expect(keys("rows")).toBe("5,6");
    await click("rows", "set-field");
    expect(keys("rows")).toBe("7");
    await click("rows", "clear");
    expect(keys("rows")).toBe("");
    await click("rows", "add");
    expect(keys("rows")).toBe("8");
  });
});
