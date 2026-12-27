import React, { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Dialog from "../Dialog";

function Example({ mode = "modal", empty = false }: { mode?: "modal" | "modeless"; empty?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <button>Outside</button>
      <Dialog mode={mode} visible={open} header="Details" closeBtn={false} footer={false}>
        {empty ? null : <>
          <button>First</button>
          <button disabled>Disabled</button>
          <div style={{ display: "none" }}><button>Hidden</button></div>
          <button tabIndex={-1}>Not tabbable</button>
          <button>Last</button>
        </>}
      </Dialog>
    </>
  );
}
async function openDialog(mode?: "modal" | "modeless", empty = false) {
  render(<Example mode={mode} empty={empty} />);
  const opener = screen.getByRole("button", { name: "Open" });
  opener.focus();
  fireEvent.click(opener);
  const header = await screen.findByText("Details");
  const wrap = header.closest(".t-dialog__ctx") as HTMLElement;
  await waitFor(() => expect(document.activeElement).toBe(wrap));
  return wrap;
}
const tab = (node: HTMLElement, shiftKey = false) => fireEvent.keyDown(node, { key: "Tab", shiftKey });

describe("Dialog modal keyboard containment", () => {
  it("shifts focus from initial wrapper to first or last and wraps both boundaries", async () => {
    const wrap = await openDialog();
    const first = screen.getByRole("button", { name: "First" });
    const last = screen.getByRole("button", { name: "Last" });
    expect(tab(wrap)).toBe(false);
    expect(document.activeElement).toBe(first);
    expect(tab(first, true)).toBe(false);
    expect(document.activeElement).toBe(last);
    expect(tab(last)).toBe(false);
    expect(document.activeElement).toBe(first);
    wrap.focus();
    expect(tab(wrap, true)).toBe(false);
    expect(document.activeElement).toBe(last);
  });
  it("recovers from outside focus on Tab without trapping a modeless dialog", async () => {
    await openDialog();
    const outside = screen.getByRole("button", { name: "Outside" });
    outside.focus();
    expect(tab(outside, true)).toBe(false);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Last" }));
  });
  it("keeps an empty modal focused instead of leaking to the page", async () => {
    const wrap = await openDialog("modal", true);
    expect(tab(wrap)).toBe(false);
    expect(document.activeElement).toBe(wrap);
    expect(tab(wrap, true)).toBe(false);
  });
  it("leaves modeless navigation alone", async () => {
    const wrap = await openDialog("modeless");
    expect(tab(wrap)).toBe(true);
    expect(document.activeElement).toBe(wrap);
  });
});

function NestedExample() {
  const [outer, setOuter] = useState(false);
  const [inner, setInner] = useState(false);
  return <>
    <button onClick={() => setOuter(true)}>Open outer</button>
    <Dialog visible={outer} header="Outer" closeBtn={false} footer={false}>
      <button onClick={() => setInner(true)}>Open inner</button>
      <button>Outer last</button>
      <Dialog visible={inner} header="Inner" closeBtn={false} footer={false} onClose={() => setInner(false)} closeOnEscKeydown>
        <button>Inner first</button>
        <button>Inner last</button>
      </Dialog>
    </Dialog>
  </>;
}

it("only contains Tab in the topmost modal and restores the outer trap on Escape", async () => {
  render(<NestedExample />);
  fireEvent.click(screen.getByRole("button", { name: "Open outer" }));
  const innerTrigger = await screen.findByRole("button", { name: "Open inner" });
  innerTrigger.focus();
  fireEvent.click(innerTrigger);
  const last = await screen.findByRole("button", { name: "Inner last" });
  last.focus();
  expect(tab(last)).toBe(false);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Inner first" }));
  fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  await waitFor(() => expect(document.activeElement).toBe(innerTrigger));
  expect(tab(innerTrigger, true)).toBe(false);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Outer last" }));
});

it("wraps the checked radio at the boundary rather than counting unchecked radios as Tab stops", async () => {
  render(<Dialog visible header="Options" footer={false} closeBtn={false}>
    <button>First option</button>
    <input type="radio" name="choice" aria-label="Checked choice" defaultChecked />
    <input type="radio" name="choice" aria-label="Other choice" />
  </Dialog>);
  const checked = await screen.findByRole("radio", { name: "Checked choice" });
  checked.focus();
  expect(tab(checked)).toBe(false);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "First option" }));
  expect(tab(document.activeElement as HTMLElement, true)).toBe(false);
  expect(document.activeElement).toBe(checked);
});
