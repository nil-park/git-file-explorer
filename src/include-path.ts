import { isAbsolute, relative, resolve, sep } from "node:path";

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
