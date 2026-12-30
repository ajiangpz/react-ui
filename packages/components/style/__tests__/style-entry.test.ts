import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("样式导出", () => {
  it("全局 css.js 应导入同级 index.css", () => {
    const cssEntry = readFileSync(resolve(__dirname, "../../../tendaui-react/es/style/css.js"), "utf8");
    expect(cssEntry).toContain('import "./index.css";');
  });
});
