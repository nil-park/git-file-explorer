export interface ParsedCodeFileList {
  uris: string[];
  invalidLines: string[];
}

export function parseCodeFileList(bytes: Uint8Array): ParsedCodeFileList {
  const text = Buffer.from(bytes).toString("utf8");
  const uris: string[] = [];
  const invalidLines: string[] = [];

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replaceAll("\0", "").trim();
    if (!line) {
      continue;
    }
    try {
      new URL(line);
      uris.push(line);
    } catch {
      invalidLines.push(line);
    }
  }

  return { uris, invalidLines };
}
