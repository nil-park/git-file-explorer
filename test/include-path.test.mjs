import assert from "node:assert/strict";
import { join, resolve } from "node:path";
import test from "node:test";
import { toIncludedPath } from "../out/include-path.js";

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
