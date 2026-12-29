import React, { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Dialog from "../Dialog";
import Popup from "../../popup/Popup";

const tab = (shiftKey = false) => fireEvent.keyDown(document.activeElement!, { key: "Tab", shiftKey });

function PopupDialog({ nested = false }: { nested?: boolean }) {
  const [visible, setVisible] = useState(true);
  return <>
    <Popup visible content={<button>Unrelated popup control</button>} trigger="click">
      <button>Unrelated popup trigger</button>
    </Popup>
    <Dialog visible header="Popup dialog" footer={false} closeBtn={false}>
      <button>Before</button>
      <Popup visible={visible} onVisibleChange={setVisible} trigger="click" content={<>
        <input type="checkbox" aria-label="Popup first" />
        {nested && <Popup visible trigger="click" content={<button>Nested popup control</button>}>
          <button>Nested popup trigger</button>
        </Popup>}
        <input type="checkbox" aria-label="Popup second" />
      </>}>
        <button>Owned popup trigger</button>
      </Popup>
      <button>After</button>
    </Dialog>
  </>;
}

async function ready() {
  const wrap = (await screen.findByText("Popup dialog")).closest(".t-dialog__ctx") as HTMLElement;
  const first = await screen.findByRole("checkbox", { name: "Popup first" });
  expect(wrap.contains(first)).toBe(false); // Real Popup renders into a body portal.
  return { wrap, first, second: screen.getByRole("checkbox", { name: "Popup second" }) };
}

describe("Dialog keyboard containment with body-portaled Popup", () => {
  it("keeps Tab and Shift+Tab within the owned popup and returns to adjacent dialog controls", async () => {
    render(<PopupDialog />);
    const { first, second } = await ready();
    const trigger = screen.getByRole("button", { name: "Owned popup trigger" });
    const before = screen.getByRole("button", { name: "Before" });
    const after = screen.getByRole("button", { name: "After" });
    first.focus();
    expect(tab()).toBe(false);
    expect(document.activeElement).toBe(second);
    expect(tab(true)).toBe(false);
    expect(document.activeElement).toBe(first);
    expect(tab(true)).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(tab()).toBe(false);
    expect(document.activeElement).toBe(first);
    second.focus();
    expect(tab()).toBe(false);
    expect(document.activeElement).toBe(after);
    expect(tab()).toBe(false);
    expect(document.activeElement).toBe(before);
  });

  it("does not grant unrelated body popups a place in the modal focus cycle", async () => {
    render(<PopupDialog />);
    await ready();
    const unrelated = screen.getByRole("button", { name: "Unrelated popup control" });
    unrelated.focus();
    expect(tab()).toBe(false);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Before" }));
    unrelated.focus();
    expect(tab(true)).toBe(false);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "After" }));
  });

  it("includes transitively owned nested popups in their logical trigger position", async () => {
    render(<PopupDialog nested />);
    const { first, second } = await ready();
    const trigger = screen.getByRole("button", { name: "Nested popup trigger" });
    const nested = screen.getByRole("button", { name: "Nested popup control" });
    first.focus();
    expect(tab()).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(tab()).toBe(false);
    expect(document.activeElement).toBe(nested);
    expect(tab()).toBe(false);
    expect(document.activeElement).toBe(second);
    expect(tab(true)).toBe(false);
    expect(document.activeElement).toBe(nested);
  });

  it("excludes a closed popup even when destroyOnClose is false", async () => {
    render(<PopupDialog />);
    const { wrap, first } = await ready();
    const trigger = screen.getByRole("button", { name: "Owned popup trigger" });
    fireEvent.click(trigger);
    await waitFor(() => expect(first).not.toBeVisible());
    wrap.focus();
    expect(tab()).toBe(false);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Before" }));
    const after = screen.getByRole("button", { name: "After" });
    after.focus();
    expect(tab()).toBe(false);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Before" }));
  });
});

function NestedDialogWithPopup() {
  const [inner, setInner] = useState(false);
  return <Dialog visible header="Outer popup dialog" footer={false} closeBtn={false}>
    <Popup visible trigger="click" content={<>
      <button onClick={() => setInner(true)}>Open inner dialog</button>
      <button>Outer popup next</button>
    </>}>
      <button>Outer popup trigger</button>
    </Popup>
    <Dialog visible={inner} header="Inner popup dialog" footer={false} closeBtn={false} closeOnEscKeydown onClose={() => setInner(false)}>
      <button>Inner before</button>
      <Popup visible trigger="click" content={<button>Inner popup option</button>}>
        <button>Inner popup trigger</button>
      </Popup>
      <button>Inner after</button>
    </Dialog>
  </Dialog>;
}

it("traps only the topmost modal's popup scope and restores the outer popup opener", async () => {
  render(<NestedDialogWithPopup />);
  const opener = await screen.findByRole("button", { name: "Open inner dialog" });
  opener.focus();
  fireEvent.click(opener);
  const innerOption = await screen.findByRole("button", { name: "Inner popup option" });
  innerOption.focus();
  expect(tab()).toBe(false);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Inner after" }));
  expect(tab()).toBe(false);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Inner before" }));
  innerOption.focus();
  fireEvent.keyDown(innerOption, { key: "Escape" });
  await waitFor(() => expect(document.activeElement).toBe(opener));
  expect(tab()).toBe(false);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Outer popup next" }));
});
