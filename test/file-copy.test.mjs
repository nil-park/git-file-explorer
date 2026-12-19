import assert from "node:assert/strict";
import test from "node:test";
import { isSelfOrDescendantPath, pickCopyName } from "../out/file-copy.js";

test("detects self and descendant paths on Windows", () => {
  assert.equal(isSelfOrDescendantPath("C:\\a", "C:\\a"), true);
  assert.equal(isSelfOrDescendantPath("C:\\a\\", "C:\\a"), true);
  assert.equal(isSelfOrDescendantPath("C:\\a", "c:\\A\\sub"), true);
  assert.equal(isSelfOrDescendantPath("C:\\a", "C:\\a\\b\\c"), true);
  assert.equal(isSelfOrDescendantPath("C:\\a", "C:\\a\\..foo"), true);
});

test("does not match prefix-only siblings, parents, or other drives", () => {
  assert.equal(isSelfOrDescendantPath("C:\\a", "C:\\ab"), false);
  assert.equal(isSelfOrDescendantPath("C:\\a", "C:\\ab\\c"), false);
  assert.equal(isSelfOrDescendantPath("C:\\a\\b", "C:\\a"), false);
  assert.equal(isSelfOrDescendantPath("C:\\a", "C:\\b"), false);
  assert.equal(isSelfOrDescendantPath("C:\\a", "D:\\a\\b"), false);
});

test("keeps original name when there is no collision", () => {
  assert.equal(pickCopyName("a.txt", new Set(["b.txt"])), "a.txt");
});

test("appends copy suffix and increments on file collisions", () => {
  assert.equal(pickCopyName("a.txt", new Set(["a.txt"])), "a copy.txt");
  assert.equal(
    pickCopyName("a.txt", new Set(["a.txt", "a copy.txt"])),
    "a copy 2.txt",
  );
  assert.equal(pickCopyName("a.txt", new Set(["A.TXT"])), "a copy.txt");
  assert.equal(
    pickCopyName("archive.tar.gz", new Set(["archive.tar.gz"])),
    "archive.tar copy.gz",
  );
});

test("handles dotfiles, extensionless files, folders, and special characters", () => {
  assert.equal(pickCopyName(".bashrc", new Set([".bashrc"])), ".bashrc copy");
  assert.equal(
    pickCopyName(".bashrc", new Set([".bashrc", ".bashrc copy"])),
    ".bashrc copy 2",
  );
  assert.equal(
    pickCopyName(".config.json", new Set([".config.json"])),
    ".config copy.json",
  );
  assert.equal(
    pickCopyName("Makefile", new Set(["Makefile"])),
    "Makefile copy",
  );
  assert.equal(pickCopyName("src", new Set(["src"]), true), "src copy");
  assert.equal(pickCopyName("v1.0", new Set(["v1.0"]), true), "v1.0 copy");
  assert.equal(
    pickCopyName("한글 'file' $[1].txt", new Set(["한글 'file' $[1].txt"])),
    "한글 'file' $[1] copy.txt",
  );
});
