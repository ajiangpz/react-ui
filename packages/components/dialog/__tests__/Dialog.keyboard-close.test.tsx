import React, { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Dialog } from "..";

function Example({ onConfirm, onClose }: { onConfirm: () => void; onClose: (trigger: string) => void }) {
  const [visible, setVisible] = useState(false);
  return <>
    <button onClick={() => setVisible(true)}>Open dialog</button>
    <Dialog visible={visible} header="Confirm action" confirmOnEnter
      onConfirm={onConfirm}
      onClose={({ trigger }) => { onClose(trigger); setVisible(false); }}
      cancelBtn="Cancel choice" confirmBtn="Confirm choice">
      <button>Custom action</button>
    </Dialog>
  </>;
}

describe("Dialog keyboard close and confirmation", () => {
  it.each(["Enter", " "])("closes via the default accessible close using %s without confirming", async (key) => {
    const confirm = vi.fn();
    const close = vi.fn();
    render(<Example onConfirm={confirm} onClose={close} />);
    const trigger = screen.getByRole("button", { name: "Open dialog" });
    trigger.focus();
    fireEvent.click(trigger);
    const closeButton = await screen.findByRole("button", { name: /关闭|Close/ });
    expect(closeButton.tabIndex).toBe(0);
    closeButton.focus();
    fireEvent.keyDown(closeButton, { key });
    fireEvent.keyUp(closeButton, { key });
    expect(close).toHaveBeenCalledExactlyOnceWith("close-btn");
    expect(confirm).not.toHaveBeenCalled();
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it("does not implicitly confirm when Enter is handled by another button", async () => {
    const confirm = vi.fn();
    const close = vi.fn();
    render(<Example onConfirm={confirm} onClose={close} />);
    fireEvent.click(screen.getByRole("button", { name: "Open dialog" }));
    for (const name of ["Custom action", "Cancel choice", "Confirm choice"]) {
      const button = await screen.findByRole("button", { name });
      button.focus();
      fireEvent.keyDown(button, { key: "Enter" });
      expect(confirm).not.toHaveBeenCalled();
    }
    // jsdom does not synthesize a native click for keyDown.
    fireEvent.click(screen.getByRole("button", { name: "Confirm choice" }));
    expect(confirm).toHaveBeenCalledTimes(1);
  });
});
