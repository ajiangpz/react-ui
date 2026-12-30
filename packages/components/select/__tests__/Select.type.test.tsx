import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import { Select } from "..";

interface ProjectOption {
  label: string;
  value: string;
}

describe("Select 类型推断", () => {
  it("options 数组应推断选项类型，value 和 onChange 均使用字符串类型", () => {
    const options: ProjectOption[] = [
      { label: "简体中文", value: "zh-CN" },
      { label: "English", value: "en-US" },
    ];
    const handleChange = vi.fn((value: string) => {
      expect(value).toBe("en-US");
    });

    render(
      <Select
        options={options}
        value="zh-CN"
        onChange={handleChange}
      />,
    );

    fireEvent.click(screen.getByRole("textbox"));
    fireEvent.click(screen.getByText("English"));

    expect(handleChange).toHaveBeenCalledWith(
      "en-US",
      expect.objectContaining({
        option: options[1],
        selectedOptions: [options[1]],
      }),
    );
  });
});
