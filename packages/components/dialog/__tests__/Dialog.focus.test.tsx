import React, { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Dialog from "../Dialog";

function DialogExample() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open details</button>
      <Dialog header="Details" visible={open} closeOnEscKeydown onClose={() => setOpen(false)}>
        <button>Inside details</button>
      </Dialog>
    </>
  );
}

describe("Dialog component focus", () => {
  it("focuses the portaled dialog after an open and restores the opener after Escape", async () => {
    const { container } = render(<DialogExample />);
    const opener = screen.getByRole("button", { name: "Open details" });
    opener.focus();
    fireEvent.click(opener);
    const inside = await screen.findByRole("button", { name: "Inside details" });
    const wrapper = inside.closest(".t-dialog__ctx") as HTMLElement;
    expect(container.contains(wrapper)).toBe(false);
    await waitFor(() => expect(document.activeElement).toBe(wrapper));
    inside.focus();
    fireEvent.keyDown(inside, { key: "Escape" });
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });
});
