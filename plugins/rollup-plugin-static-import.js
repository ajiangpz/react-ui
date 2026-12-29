import fs from "node:fs";
import path from "node:path";

import glob from "glob";

import { createFilter } from "@rollup/pluginutils";

const makePathAbsolute = (p, rootPath) => {
  if (path.isAbsolute(p)) {
    return p;
  }
  return path.join(rootPath, p);
};

const staticImport = (options) => {
  const pluginOptions = Object.assign(
    {},
    {
      include: [],
      exclude: [],
      projectRoot: process.cwd(),
      baseDir: "src"
    },
    options
  );

  const projectRoot = pluginOptions.projectRoot;
  const absoluteIncludes = pluginOptions.include.map((p) => makePathAbsolute(p, projectRoot).replaceAll("\\", "/"));
  const absoluteExcludes = pluginOptions.exclude.map((p) => makePathAbsolute(p, projectRoot).replaceAll("\\", "/"));

  const filter = createFilter(absoluteIncludes, absoluteExcludes, { resolve: false });
  const baseDir = makePathAbsolute(pluginOptions.baseDir, projectRoot);

  const self = {
    name: "static-import",
    resolveId: {
      order: "pre",
      handler(source, importer) {
        const id = path.resolve(projectRoot, path.dirname(importer || "./"), source).replaceAll("\\", "/");
        if (!filter(id)) {
          return;
        }
        // Keep the separately emitted stylesheet loader external before dependency resolution.
        return { id, external: true };
      }
    },
    buildStart() {
      // emit matching files and add them to watch list at the start of build
      absoluteIncludes
        .flatMap((inc) => glob.sync(inc))
        .forEach((id) => {
          this.emitFile({
            type: "asset",
            source: fs.readFileSync(id),
            fileName: path.relative(baseDir, id).replaceAll("\\", "/")
          });
          this.addWatchFile(id);
        });
    },
    watchChange(id) {
      if (!filter(id)) {
        return;
      }
      // emit file if changed file matches filters
      this.emitFile({
        type: "asset",
        source: fs.readFileSync(id),
        fileName: path.relative(baseDir, id).replaceAll("\\", "/")
      });
    }
  };

  return self;
};

export default staticImport;
