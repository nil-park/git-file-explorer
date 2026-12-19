import * as vscode from "vscode";
import { splitIncludePattern, toIncludedPath } from "./include-path";

function isFileNotFound(error: unknown): boolean {
  return (
    error instanceof vscode.FileSystemError && error.code === "FileNotFound"
  );
}

async function statIfExists(
  uri: vscode.Uri,
): Promise<vscode.FileStat | undefined> {
  try {
    return await vscode.workspace.fs.stat(uri);
  } catch (error) {
    if (isFileNotFound(error)) {
      return undefined;
    }
    throw error;
  }
}

async function findPatternPaths(
  root: vscode.Uri,
  pattern: string,
  token: vscode.CancellationToken,
): Promise<string[]> {
  const target = splitIncludePattern(pattern);

  if (target.kind === "file") {
    const fileUri = vscode.Uri.joinPath(root, target.path);
    if (
      fileUri.scheme !== root.scheme ||
      fileUri.authority !== root.authority
    ) {
      return [];
    }
    const includedPath = toIncludedPath(root.fsPath, fileUri.fsPath);
    if (includedPath === undefined) {
      return [];
    }
    const stat = await statIfExists(fileUri);
    if (token.isCancellationRequested || !stat) {
      return [];
    }
    return (stat.type & vscode.FileType.File) !== 0 ? [includedPath] : [];
  }

  let searchBase = root;
  if (target.base !== undefined) {
    const baseUri = vscode.Uri.joinPath(root, target.base);
    if (
      baseUri.scheme !== root.scheme ||
      baseUri.authority !== root.authority ||
      toIncludedPath(root.fsPath, baseUri.fsPath) === undefined
    ) {
      return [];
    }
    const stat = await statIfExists(baseUri);
    if (
      token.isCancellationRequested ||
      !stat ||
      (stat.type & vscode.FileType.Directory) === 0
    ) {
      return [];
    }
    searchBase = baseUri;
  }

  const files = await vscode.workspace.findFiles(
    new vscode.RelativePattern(searchBase, target.pattern),
    null,
    undefined,
    token,
  );
  if (token.isCancellationRequested) {
    return [];
  }

  const found: string[] = [];
  for (const file of files) {
    if (file.scheme === root.scheme && file.authority === root.authority) {
      const includedPath = toIncludedPath(root.fsPath, file.fsPath);
      if (includedPath !== undefined) {
        found.push(includedPath);
      }
    }
  }
  return found;
}

export async function findIncludedFiles(
  root: vscode.Uri,
  patterns: string[],
  token: vscode.CancellationToken,
  onPatternPaths: (pattern: string, paths: string[]) => void,
): Promise<string | undefined> {
  let message: string | undefined;

  for (const pattern of patterns) {
    if (token.isCancellationRequested) {
      break;
    }
    try {
      const found = await findPatternPaths(root, pattern, token);
      if (token.isCancellationRequested) {
        break;
      }
      onPatternPaths(pattern, found);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      message ??= `Included file search failed (${pattern}): ${detail}`;
    }
  }

  return message;
}
