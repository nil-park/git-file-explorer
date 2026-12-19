import { posix, win32 } from "node:path";
import * as vscode from "vscode";
import { formatAbsolutePath } from "./copy-path";
import { isSelfOrDescendantPath, pickCopyName } from "./file-copy";
import type { TreeNode } from "./tree";
import {
  getClipboardFiles,
  setClipboardFile,
  type ClipboardFilesResult,
} from "./windows-clipboard";

interface CopyPasteEntry {
  node: TreeNode;
  root: vscode.Uri;
}

export async function copyEntry(entry: CopyPasteEntry): Promise<void> {
  const uri = vscode.Uri.joinPath(entry.root, entry.node.path);
  try {
    await vscode.workspace.fs.stat(uri);
  } catch (error) {
    void vscode.window.showErrorMessage(
      `Cannot copy "${entry.node.name}": ${formatErrorMessage(error)}`,
    );
    return;
  }

  try {
    await setClipboardFile(formatAbsolutePath(uri.fsPath), uri.toString());
  } catch (error) {
    void vscode.window.showErrorMessage(
      `Failed to copy "${entry.node.name}": ${formatErrorMessage(error)}`,
    );
  }
}

export async function pasteEntries(
  entry: CopyPasteEntry,
  refresh: () => Promise<void>,
): Promise<void> {
  let clipboard: ClipboardFilesResult;
  try {
    clipboard = await getClipboardFiles();
  } catch (error) {
    void vscode.window.showErrorMessage(
      `Failed to read clipboard: ${formatErrorMessage(error)}`,
    );
    return;
  }

  const { sources, failures } = resolveClipboardSources(clipboard);
  if (sources.length === 0 && failures.length === 0) {
    void vscode.window.showInformationMessage(
      "No files or folders in clipboard to paste.",
    );
    return;
  }

  const targetDirPath =
    entry.node.kind === "folder"
      ? entry.node.path
      : getParentTreePath(entry.node.path);
  const targetDirUri = targetDirPath
    ? vscode.Uri.joinPath(entry.root, targetDirPath)
    : entry.root;

  let existingNames: Set<string>;
  try {
    const items = await vscode.workspace.fs.readDirectory(targetDirUri);
    existingNames = new Set(items.map(([name]) => name));
  } catch (error) {
    void vscode.window.showErrorMessage(
      `Failed to read target folder: ${formatErrorMessage(error)}`,
    );
    return;
  }

  const succeeded: string[] = [];

  for (const sourcePath of sources) {
    const name = win32.basename(sourcePath);
    const sourceUri = vscode.Uri.file(sourcePath);

    let stat: vscode.FileStat;
    try {
      stat = await vscode.workspace.fs.stat(sourceUri);
    } catch (error) {
      failures.push(`${name} (${formatErrorMessage(error)})`);
      continue;
    }

    const isDirectory = (stat.type & vscode.FileType.Directory) !== 0;
    if (
      isDirectory &&
      isSelfOrDescendantPath(sourcePath, targetDirUri.fsPath)
    ) {
      failures.push(
        `${name} (cannot paste a folder into itself or a subfolder)`,
      );
      continue;
    }

    const targetName = pickCopyName(name, existingNames, isDirectory);
    const targetUri = vscode.Uri.joinPath(targetDirUri, targetName);
    try {
      await vscode.workspace.fs.copy(sourceUri, targetUri, {
        overwrite: false,
      });
      existingNames.add(targetName);
      succeeded.push(targetName);
    } catch (error) {
      failures.push(`${name} (${formatErrorMessage(error)})`);
    }
  }

  if (succeeded.length > 0) {
    await refresh();
  }

  const location = targetDirPath || "workspace root";
  const visibilityNote =
    "Untracked files stay hidden in this tree until added with git add or matched by gitFileExplorer.include.";

  if (succeeded.length === 0) {
    void vscode.window.showErrorMessage(
      `Failed to paste into ${location}: ${failures.join("; ")}`,
    );
  } else if (failures.length === 0) {
    void vscode.window.showInformationMessage(
      `Pasted into ${location}: ${succeeded.join(", ")}. ${visibilityNote}`,
    );
  } else {
    void vscode.window.showWarningMessage(
      `Pasted into ${location}: ${succeeded.join(", ")}. Failed: ${failures.join("; ")}. ${visibilityNote}`,
    );
  }
}

function resolveClipboardSources(clipboard: ClipboardFilesResult): {
  sources: string[];
  failures: string[];
} {
  if (clipboard.kind === "empty") {
    return { sources: [], failures: [] };
  }
  if (clipboard.kind === "paths") {
    return { sources: clipboard.paths, failures: [] };
  }

  const sources: string[] = [];
  const failures: string[] = clipboard.invalidLines.map(
    (line) => `${line} (invalid URI)`,
  );

  for (const rawUri of clipboard.uris) {
    let uri: vscode.Uri;
    try {
      uri = vscode.Uri.parse(rawUri, true);
    } catch (error) {
      failures.push(`${rawUri} (${formatErrorMessage(error)})`);
      continue;
    }
    if (uri.scheme !== "file") {
      failures.push(`${rawUri} (only local file URIs can be pasted)`);
      continue;
    }
    sources.push(uri.fsPath);
  }

  return { sources, failures };
}

function getParentTreePath(treePath: string): string {
  const parent = posix.dirname(treePath);
  return parent === "." ? "" : parent;
}

function formatErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
