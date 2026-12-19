import assert from "node:assert/strict";
import { join, resolve } from "node:path";
import test from "node:test";
import { splitIncludePattern, toIncludedPath } from "../out/include-path.js";

const root = resolve("workspace");

test("converts included paths to Git-style relative paths", () => {
  assert.equal(
    toIncludedPath(root, join(root, "한글 폴더", "local file.txt")),
    "한글 폴더/local file.txt",
  );
});

test("excludes Git metadata without excluding .gitignore", () => {
  assert.equal(toIncludedPath(root, join(root, ".git", "index")), undefined);
  assert.equal(
    toIncludedPath(root, join(root, "nested", ".git", "config")),
    undefined,
  );
  assert.equal(toIncludedPath(root, join(root, ".git")), undefined);
  assert.equal(
    toIncludedPath(join(root, ".git"), join(root, ".git", "index")),
    undefined,
  );
  assert.equal(toIncludedPath(root, join(root, ".gitignore")), ".gitignore");
});

test("excludes paths outside the workspace and the workspace itself", () => {
  assert.equal(
    toIncludedPath(root, join(root, "..", "other", "file.txt")),
    undefined,
  );
  assert.equal(toIncludedPath(root, root), undefined);
});

test("treats patterns without glob characters as direct file paths", () => {
  assert.deepEqual(splitIncludePattern(".codex/config.toml"), {
    kind: "file",
    path: ".codex/config.toml",
  });
});

test("splits patterns with a fixed folder prefix into base and glob", () => {
  assert.deepEqual(splitIncludePattern(".refs/**"), {
    kind: "glob",
    base: ".refs",
    pattern: "**",
  });
  assert.deepEqual(splitIncludePattern(".config/app/**"), {
    kind: "glob",
    base: ".config/app",
    pattern: "**",
  });
  assert.deepEqual(splitIncludePattern("docs/*/a.md"), {
    kind: "glob",
    base: "docs",
    pattern: "*/a.md",
  });
});

test("keeps patterns without a fixed folder prefix rooted at workspace", () => {
  assert.deepEqual(splitIncludePattern("**/settings.json"), {
    kind: "glob",
    base: undefined,
    pattern: "**/settings.json",
  });
  assert.deepEqual(splitIncludePattern("*.md"), {
    kind: "glob",
    base: undefined,
    pattern: "*.md",
  });
  assert.deepEqual(splitIncludePattern("a*/b.md"), {
    kind: "glob",
    base: undefined,
    pattern: "a*/b.md",
  });
});

test("stops base before glob characters inside folder names and braces", () => {
  assert.deepEqual(splitIncludePattern("docs/a*/b.md"), {
    kind: "glob",
    base: "docs",
    pattern: "a*/b.md",
  });
  assert.deepEqual(splitIncludePattern("docs/{a/b,c}/*.md"), {
    kind: "glob",
    base: "docs",
    pattern: "{a/b,c}/*.md",
  });
});
