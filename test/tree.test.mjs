import assert from "node:assert/strict";
import test from "node:test";
import { buildTree } from "../out/tree.js";

test("groups nested files into folders", () => {
  assert.deepEqual(buildTree(["src/lib/index.ts", "src/main.ts"]), [
    {
      kind: "folder",
      name: "src",
      path: "src",
      children: [
        {
          kind: "folder",
          name: "lib",
          path: "src/lib",
          children: [
            { kind: "file", name: "index.ts", path: "src/lib/index.ts" },
          ],
        },
        { kind: "file", name: "main.ts", path: "src/main.ts" },
      ],
    },
  ]);
});

test("sorts folders before files, then by name at every level", () => {
  const nodes = buildTree([
    "z.txt",
    "z-folder/x.txt",
    "a.txt",
    "a-folder/z.txt",
    "a-folder/z-sub/file.txt",
    "a-folder/a.txt",
    "a-folder/a-sub/file.txt",
  ]);
  assert.deepEqual(
    nodes.map((node) => node.name),
    ["a-folder", "z-folder", "a.txt", "z.txt"],
  );
  assert.deepEqual(
    nodes[0].children.map((node) => node.name),
    ["a-sub", "z-sub", "a.txt", "z.txt"],
  );
});

test("preserves Korean names and spaces", () => {
  assert.deepEqual(buildTree(["한글 폴더/ 문서 이름.txt "]), [
    {
      kind: "folder",
      name: "한글 폴더",
      path: "한글 폴더",
      children: [
        {
          kind: "file",
          name: " 문서 이름.txt ",
          path: "한글 폴더/ 문서 이름.txt ",
        },
      ],
    },
  ]);
});

test("deduplicates repeated paths", () => {
  assert.deepEqual(
    buildTree(["src/main.ts", "README.md", "src/main.ts", "README.md"]),
    buildTree(["src/main.ts", "README.md"]),
  );
});

test("returns an empty tree for an empty path list", () => {
  assert.deepEqual(buildTree([]), []);
});
