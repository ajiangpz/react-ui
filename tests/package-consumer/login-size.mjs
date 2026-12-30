import { Buffer } from "node:buffer";
import console from "node:console";
import assert from "node:assert/strict";
import { build } from "vite";

// 单独打包登录入口，避免主题编辑器等无关组件影响体积基线。
const { output } = await build({
  build: { write: false, rollupOptions: { input: "src/login.tsx", preserveEntrySignatures: "strict" } }
});
const bytes = output
  .filter((asset) => asset.fileName.endsWith(".css"))
  .reduce((total, asset) => total + Buffer.byteLength(asset.source), 0);
console.log("Login CSS bytes:", bytes);
assert(bytes > 0 && bytes <= 80000, "Expected login CSS within 80 kB");
