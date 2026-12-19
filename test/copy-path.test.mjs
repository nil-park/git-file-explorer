import assert from "node:assert/strict";
import test from "node:test";
import {
  formatAbsolutePath,
  formatBashAbsolutePath,
  formatRelativePath,
} from "../out/copy-path.js";

test("uppercases lowercase Windows drive letter in absolute path", () => {
  assert.equal(
    formatAbsolutePath("c:\\Git\\app\\src\\main.ts", "win32"),
    "C:\\Git\\app\\src\\main.ts",
  );
  assert.equal(formatAbsolutePath("d:\\folder", "win32"), "D:\\folder");
  assert.equal(
    formatAbsolutePath("C:\\Git\\app\\src\\main.ts", "win32"),
    "C:\\Git\\app\\src\\main.ts",
  );
});

test("leaves UNC and non-Windows absolute paths unchanged", () => {
  assert.equal(
    formatAbsolutePath("\\\\server\\share\\file.txt", "win32"),
    "\\\\server\\share\\file.txt",
  );
  assert.equal(
    formatAbsolutePath("/home/user/app/src/main.ts", "linux"),
    "/home/user/app/src/main.ts",
  );
  assert.equal(
    formatAbsolutePath("/Users/user/a\\b.txt", "darwin"),
    "/Users/user/a\\b.txt",
  );
  assert.equal(
    formatAbsolutePath("c:/not-windows/file.txt", "linux"),
    "c:/not-windows/file.txt",
  );
});

test("converts path separators on Windows only", () => {
  assert.equal(formatRelativePath("src/main.ts", "win32"), "src\\main.ts");
  assert.equal(
    formatRelativePath("한글 폴더/문서.txt", "win32"),
    "한글 폴더\\문서.txt",
  );
  assert.equal(formatRelativePath("README.md", "win32"), "README.md");
});

test("preserves backslashes in POSIX relative paths", () => {
  assert.equal(formatRelativePath("dir/a\\b.txt", "linux"), "dir/a\\b.txt");
  assert.equal(formatRelativePath("dir/a\\b.txt", "darwin"), "dir/a\\b.txt");
});

test("formats Windows paths for Git Bash", () => {
  assert.equal(
    formatBashAbsolutePath("c:\\Git\\app\\src\\main.ts"),
    "/c/Git/app/src/main.ts",
  );
  assert.equal(
    formatBashAbsolutePath("C:\\Git\\app\\src\\main.ts"),
    "/c/Git/app/src/main.ts",
  );
  assert.equal(
    formatBashAbsolutePath("\\\\server\\share\\file.txt"),
    "//server/share/file.txt",
  );
  assert.equal(
    formatBashAbsolutePath("D:\\한글 폴더\\my file.txt"),
    "/d/한글 폴더/my file.txt",
  );
});
