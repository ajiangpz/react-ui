import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import { Select } from "..";

const options = [
  { label: "Zero", value: 0 },
  { label: "One", value: 1 },
  { label: "Locked", value: 2, disabled: true }
];

describe("Select option interaction", () => {
  it("selects zero as a valid numeric option value", () => {
    const change = vi.fn();
    render(<Select options={options} onChange={change} />);
    fireEvent.click(screen.getByRole("textbox"));
    fireEvent.click(screen.getByText("Zero"));
    expect(change).toHaveBeenCalledWith(0, expect.objectContaining({ trigger: "check" }));
    expect(screen.getByRole("textbox")).toHaveValue("Zero");
  });

  it("allows deselecting an existing option at the maximum without allowing additional options", () => {
    const change = vi.fn();
    render(<Select multiple options={options} max={1} defaultValue={[1]} onChange={change} />);
    fireEvent.click(screen.getByRole("textbox"));
    const one = screen.getByRole("checkbox", { name: "One" });
    const zero = screen.getByRole("checkbox", { name: "Zero" });
    expect(zero).toBeDisabled();
    fireEvent.click(within(one.closest("li")!).getByText("One"));
    expect(change).toHaveBeenCalledWith([], expect.objectContaining({ trigger: "uncheck" }));
    expect(zero).not.toBeDisabled();
  });

  it("exposes selection to assistive technology and supports keyboard checkbox activation", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(<Select multiple options={options} defaultValue={[1]} onChange={change} />);
    fireEvent.click(screen.getByRole("textbox"));
    const one = screen.getByRole("checkbox", { name: "One" });
    expect(one).toBeChecked();
    one.focus();
    await user.keyboard(" ");
    expect(change).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenCalledWith([], expect.objectContaining({ trigger: "uncheck" }));
    expect(one).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Locked" })).toBeDisabled();
  });
});
