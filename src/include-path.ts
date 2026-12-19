import { isAbsolute, relative, resolve, sep } from "node:path";

export type IncludeTarget =
  | { kind: "file"; path: string }
  | { kind: "glob"; base: string | undefined; pattern: string };

const GLOB_CHAR_PATTERN = /[*?[\]{}]/;

export function splitIncludePattern(pattern: string): IncludeTarget {
  const globIndex = pattern.search(GLOB_CHAR_PATTERN);
  if (globIndex === -1) {
    return { kind: "file", path: pattern };
  }

  const slashIndex =
    globIndex > 0 ? pattern.lastIndexOf("/", globIndex - 1) : -1;
  if (slashIndex <= 0) {
    return { kind: "glob", base: undefined, pattern };
  }

  return {
    kind: "glob",
    base: pattern.slice(0, slashIndex),
    pattern: pattern.slice(slashIndex + 1),
  };
}

export function toIncludedPath(root: string, file: string): string | undefined {
  const path = relative(root, file);
  if (!path || isAbsolute(path)) {
    return undefined;
  }

  const parts = path.split(sep);
  if (
    parts[0] === ".." ||
    resolve(file)
      .split(sep)
      .some((part) => part.toLowerCase() === ".git")
  ) {
    return undefined;
  }

  return parts.join("/");
}
