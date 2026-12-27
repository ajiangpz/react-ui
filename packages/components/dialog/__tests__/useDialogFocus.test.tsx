import React, { StrictMode, useRef } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import useDialogEsc from "../hooks/useDialogEsc";

function FocusHarness({ name, visible }: { name: string; visible: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogEsc(visible, ref);
  return (
    <div tabIndex={-1} ref={ref} hidden={!visible} data-testid={name}>
      <button data-testid={`${name}-action`}>Action</button>
    </div>
  );
}

function Scenario({ outer, inner, mountOuter = true }: { outer: boolean; inner: boolean; mountOuter?: boolean }) {
  return (
    <>
      <button data-testid="opener">Open dialog</button>
      <button data-testid="outside">Outside</button>
      {mountOuter && <FocusHarness name="outer" visible={outer} />}
      <FocusHarness name="inner" visible={inner} />
    </>
  );
}

const byId = (id: string) => screen.getByTestId(id);

describe("Dialog focus lifecycle", () => {
  it("restores focus to the exact trigger on close, including repeated opens", () => {
    const { rerender } = render(<Scenario outer={false} inner={false} />);
    byId("opener").focus();
    rerender(<Scenario outer inner={false} />);
    expect(document.activeElement).toBe(byId("outer"));
    byId("outer-action").focus();
    rerender(<Scenario outer={false} inner={false} />);
    expect(document.activeElement).toBe(byId("opener"));

    byId("outside").focus();
    rerender(<Scenario outer inner={false} />);
    expect(document.activeElement).toBe(byId("outer"));
    rerender(<Scenario outer={false} inner={false} />);
    expect(document.activeElement).toBe(byId("outside"));
  });

  it("returns a nested dialog to its actual trigger inside the parent", () => {
    const { rerender } = render(<Scenario outer={false} inner={false} />);
    byId("opener").focus();
    rerender(<Scenario outer inner={false} />);
    byId("outer-action").focus();
    rerender(<Scenario outer inner />);
    expect(document.activeElement).toBe(byId("inner"));
    rerender(<Scenario outer inner={false} />);
    expect(document.activeElement).toBe(byId("outer-action"));
    rerender(<Scenario outer={false} inner={false} />);
    expect(document.activeElement).toBe(byId("opener"));
  });

  it("does not steal focus when a non-top dialog disappears and preserves the surviving return target", () => {
    const { rerender } = render(<Scenario outer={false} inner={false} />);
    byId("opener").focus();
    rerender(<Scenario outer inner={false} />);
    byId("outer-action").focus();
    rerender(<Scenario outer inner />);
    rerender(<Scenario outer={false} inner mountOuter={false} />);
    expect(document.activeElement).toBe(byId("inner"));
    rerender(<Scenario outer={false} inner={false} mountOuter={false} />);
    expect(document.activeElement).toBe(byId("opener"));
  });

  it("restores the opener when the visible dialog unmounts", () => {
    const { rerender } = render(<Scenario outer={false} inner={false} />);
    byId("opener").focus();
    rerender(<Scenario outer inner={false} />);
    expect(document.activeElement).toBe(byId("outer"));
    rerender(<Scenario outer={false} inner={false} mountOuter={false} />);
    expect(document.activeElement).toBe(byId("opener"));
  });

  it("honors a user's focus outside a non-modal dialog rather than stealing it on close", () => {
    const { rerender } = render(<Scenario outer={false} inner={false} />);
    byId("opener").focus();
    rerender(<Scenario outer inner={false} />);
    byId("outside").focus();
    rerender(<Scenario outer={false} inner={false} />);
    expect(document.activeElement).toBe(byId("outside"));
  });

  it("restores a sibling modeless dialog to its own outside trigger", () => {
    const { rerender } = render(<Scenario outer={false} inner={false} />);
    byId("opener").focus();
    rerender(<Scenario outer inner={false} />);
    byId("outside").focus();
    rerender(<Scenario outer inner />);
    expect(document.activeElement).toBe(byId("inner"));
    rerender(<Scenario outer inner={false} />);
    expect(document.activeElement).toBe(byId("outside"));
  });

  it("survives StrictMode effect teardown without losing the original opener", () => {
    const { rerender } = render(<StrictMode><button data-testid="opener">Open</button></StrictMode>);
    byId("opener").focus();
    rerender(<StrictMode><button data-testid="opener">Open</button><FocusHarness name="strict" visible /></StrictMode>);
    expect(document.activeElement).toBe(byId("strict"));
    rerender(<StrictMode><button data-testid="opener">Open</button></StrictMode>);
    expect(document.activeElement).toBe(byId("opener"));
  });
});
