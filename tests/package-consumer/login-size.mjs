import { Buffer } from "node:buffer";
import console from "node:console";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { build } from "vite";

// 单独打包登录入口，避免主题编辑器等无关组件影响体积基线。
const { output } = await build({
  build: { write: false, rollupOptions: { input: "src/login.tsx", preserveEntrySignatures: "strict" } }
});
const bytes = output
  .filter((asset) => asset.fileName.endsWith(".css"))
  .reduce((total, asset) => total + Buffer.byteLength(asset.source), 0);
console.log("Login CSS bytes:", bytes);
assert(bytes > 0 && bytes <= 60000, "Expected login CSS within 60 kB");

// 统计实际写入产物的模块。登录表单没有日期组件，不应携带日期运行库。
const chunks = output.filter((asset) => asset.type === "chunk");
const jsBytes = chunks.reduce((total, chunk) => total + Buffer.byteLength(chunk.code), 0);
console.log("Login JS bytes:", jsBytes);
const modules = chunks.flatMap((chunk) => Object.keys(chunk.modules)).map((id) => id.replaceAll("\\", "/"));
assert(!modules.some((id) => id.includes("/node_modules/dayjs/")), "Unexpected Day.js in login");
assert(jsBytes > 0 && jsBytes <= 270000, "Expected login JS within 270 kB");

// 单选入口不能通过多选输入框间接加载标签组件、颜色计算库或复选框样式。
const multiModules = modules.filter((id) => /\/(tinycolor2|tag-input|tag)\//.test(id));
assert.deepEqual(multiModules, []);
for (const asset of output.filter((file) => file.fileName.endsWith(".css"))) {
  assert.doesNotMatch(asset.source.toString(), /\.t-(tag|checkbox)(?![a-z])/);
}

// 通过组件库自己的依赖解析 Day.js，兼容 pnpm 隔离安装。
const require = createRequire(import.meta.url);
const dayjs = createRequire(require.resolve("@tendaui/react/package.json"))("dayjs");
const { default: zhCN } = await import("@tendaui/react/es/locale/zh_CN.js");
assert.equal(zhCN.datePicker.dayjsLocale, "zh-cn");
assert.equal(dayjs().locale("zh-cn").locale(), "zh-cn", "Chinese date locale must register on explicit import");
