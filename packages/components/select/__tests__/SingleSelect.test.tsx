import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import { Select } from "..";
import { SingleSelect } from "../../single-select";

const options = [
  { label: "简体中文", value: "zh" },
  { label: "English", value: "en" }
];

describe("Select 单选入口", () => {
  it("保留默认值、选项上下文和单选输入框", async () => {
    const change = vi.fn();
    render(<SingleSelect defaultValue="zh" options={options} onChange={change} />);
    const input = screen.getByRole("textbox");
    expect(input).toHaveValue("简体中文");
    fireEvent.click(input);
    const english = await screen.findByText("English");
    expect(screen.queryByRole("checkbox")).toBeNull();
    fireEvent.click(english);
    expect(change).toHaveBeenCalledWith("en", expect.objectContaining({ selectedOptions: [options[1]] }));
    await waitFor(() => expect(input).toHaveValue("English"));
  });

  it("保留 Option 和 OptionGroup 静态成员", () => {
    expect(SingleSelect.Option).toBe(Select.Option);
    expect(SingleSelect.OptionGroup).toBe(Select.OptionGroup);
  });

  it("完整入口切换到多选后仍能显示标签和复选框", async () => {
    const { rerender, container } = render(<Select options={options} value="zh" />);
    rerender(<Select multiple options={options} value={["zh"]} />);
    expect(container.querySelector(".t-tag")).toHaveTextContent("简体中文");
    fireEvent.click(screen.getByRole("textbox"));
    expect(await screen.findAllByRole("checkbox")).toHaveLength(2);
  });
});
