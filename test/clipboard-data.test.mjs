import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import test from "node:test";
import { parseCodeFileList } from "../out/clipboard-data.js";

test("parses file URIs separated by LF or CRLF", () => {
  const bytes = Buffer.from(
    "file:///c%3A/Git/app/a.txt\nfile:///c%3A/%ED%95%9C%EA%B8%80/my%20file.txt\r\n",
    "utf8",
  );
  assert.deepEqual(parseCodeFileList(bytes), {
    uris: [
      "file:///c%3A/Git/app/a.txt",
      "file:///c%3A/%ED%95%9C%EA%B8%80/my%20file.txt",
    ],
    invalidLines: [],
  });
});

test("ignores trailing null bytes and empty lines", () => {
  const bytes = Buffer.from(
    "file:///c%3A/Git/app/a.txt\0\n\0\n\r\nfile:///c%3A/Git/app/b.txt\0\0",
    "utf8",
  );
  assert.deepEqual(parseCodeFileList(bytes), {
    uris: ["file:///c%3A/Git/app/a.txt", "file:///c%3A/Git/app/b.txt"],
    invalidLines: [],
  });
});

test("separates invalid lines and keeps non-file URIs for scheme checking", () => {
  const bytes = Buffer.from(
    "not a uri\nhttps://example.com/file.txt\nvscode-remote://wsl+ubuntu/home/a.txt\n",
    "utf8",
  );
  assert.deepEqual(parseCodeFileList(bytes), {
    uris: [
      "https://example.com/file.txt",
      "vscode-remote://wsl+ubuntu/home/a.txt",
    ],
    invalidLines: ["not a uri"],
  });
});

test("returns empty arrays for empty bytes", () => {
  assert.deepEqual(parseCodeFileList(new Uint8Array()), {
    uris: [],
    invalidLines: [],
  });
});
