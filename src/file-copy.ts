import { win32 } from "node:path";

export function isSelfOrDescendantPath(
  source: string,
  targetDir: string,
): boolean {
  const normalizedSource = win32.resolve(source).toLowerCase();
  const normalizedTarget = win32.resolve(targetDir).toLowerCase();
  const relative = win32.relative(normalizedSource, normalizedTarget);
  return (
    relative === "" ||
    (relative !== ".." &&
      !relative.startsWith("..\\") &&
      !win32.isAbsolute(relative))
  );
}

export function pickCopyName(
  name: string,
  existingNames: ReadonlySet<string>,
  isDirectory = false,
): string {
  const lowerExisting = new Set(
    [...existingNames].map((entry) => entry.toLowerCase()),
  );
  if (!lowerExisting.has(name.toLowerCase())) {
    return name;
  }

  const { stem, extension } = splitFileName(name, isDirectory);
  const firstCandidate = `${stem} copy${extension}`;
  if (!lowerExisting.has(firstCandidate.toLowerCase())) {
    return firstCandidate;
  }

  let index = 2;
  while (true) {
    const candidate = `${stem} copy ${index}${extension}`;
    if (!lowerExisting.has(candidate.toLowerCase())) {
      return candidate;
    }
    index += 1;
  }
}

function splitFileName(
  name: string,
  isDirectory: boolean,
): { stem: string; extension: string } {
  if (isDirectory) {
    return { stem: name, extension: "" };
  }
  const dotIndex = name.lastIndexOf(".");
  if (dotIndex <= 0) {
    return { stem: name, extension: "" };
  }
  return {
    stem: name.slice(0, dotIndex),
    extension: name.slice(dotIndex),
  };
}
