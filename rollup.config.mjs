import nodeResolve from "@rollup/plugin-node-resolve";
import ignoreImport from "./plugins/rollup-plugin-ignore-import.js";
import staticImport from "./plugins/rollup-plugin-static-import.js";
import styles from "rollup-plugin-styles";
import esbuild from "rollup-plugin-esbuild";
import babel from "@rollup/plugin-babel";
import { DEFAULT_EXTENSIONS } from "@babel/core";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import json from "@rollup/plugin-json";
import { readFileSync } from "fs";
const filename = fileURLToPath(import.meta.url);
const __dirname = dirname(filename);
import commonjs from "@rollup/plugin-commonjs";
import fg from "fast-glob";
import url from "@rollup/plugin-url";
const inputList = [
  "packages/components/**/index.ts",
  // 默认配置不再导入日期语言包，保留显式选择中文时的独立入口。
  "packages/components/locale/zh_CN.ts",
  "packages/components/**/*.jsx",
  "packages/components/**/*.tsx",
  "!packages/components/**/*.stories.tsx",
  "!packages/components/**/_example/**",
  "!packages/components/**/_usage/**",
  "!packages/components/**/__tests__/**",
  "!packages/components/**/*.{test,spec}.{ts,tsx,js,jsx}"
];
const pkg = JSON.parse(readFileSync(resolve(__dirname, "packages/tendaui-react/package.json"), "utf-8"));
const externalDeps = Object.keys(pkg.dependencies || {});
const externalPeerDeps = Object.keys(pkg.peerDependencies || {});

const styleInputList = fg.sync(["packages/components/**/style/index.js"], {
  onlyDirectories: false
});
const componentInputList = fg.sync(inputList, {
  onlyFiles: true
});
const componentInputMap = Object.fromEntries(
  componentInputList.map((file) => [
    file.replace(/^packages\/components\//, "").replace(/\.[^.]+$/, ""),
    file
  ])
);

const baseConfig = {
  input: componentInputMap,
  treeshake: false,
  external: externalDeps.concat(externalPeerDeps),
  plugins: [
    nodeResolve({
      extensions: [".mjs", ".js", ".json", ".node", ".ts", ".tsx"]
    }),
    commonjs(),
    esbuild({
      include: /\.[jt]sx?$/,
      target: "esnext",
      minify: false,
      treeShaking: false,
      jsx: "transform",
      jsxFactory: "React.createElement",
      jsxFragment: "React.Fragment",
      tsconfig: resolve(__dirname, "./tsconfig.build.json")
    }),
    babel({
      // ES 模块按原生支持模块的浏览器转译，避免重复展开解构、箭头函数等语法。
      targets: { esmodules: true },
      babelHelpers: "runtime",
      // 声明包内实际运行库版本，让 Babel 复用 objectSpread2 等辅助函数。
      plugins: [["@babel/plugin-transform-runtime", { version: pkg.dependencies["@babel/runtime"] }]],
      extensions: [...DEFAULT_EXTENSIONS, ".ts", ".tsx"],
      exclude: "node_modules/**"
    }),

    url(),
    json(),
    staticImport({
      baseDir: "packages/components",
      include: ["packages/components/**/style/css.js"]
    }),
    ignoreImport({
      include: ["packages/components/*/style/*"],
      body: 'import "./css.js";'
    })
  ],
  output: {
    dir: "packages/tendaui-react/es",
    format: "esm",
    sourcemap: true,
    chunkFileNames: "_chunks/dep-[hash].js"
  }
};

const cssConfig = {
  input: styleInputList,
  plugins: [
    styles({
      mode: ["extract"],
      sass: {
        silenceDeprecations: ["legacy-js-api", "import", "slash-div"]
      }
    }),
    {
      name: "component-style-entry",
      renderChunk(_code, chunk) {
        if (chunk.isEntry) {
          const hasStyles = readFileSync(chunk.facadeModuleId, "utf8").trim().length > 0;
          return { code: hasStyles ? 'import "./index.css";\n' : "", map: null };
        }
      }
    }
  ],
  output: {
    dir: "packages/tendaui-react/es",
    assetFileNames: "[name][extname]",
    preserveModules: true,
    preserveModulesRoot: "packages/components",
    format: "esm",
    sourcemap: true
  },
  onwarn(warning, warn) {
    // 忽略空 chunk 警告
    if (warning.code === "EMPTY_BUNDLE") return;
    warn(warning);
  }
};

export default [cssConfig, baseConfig];
