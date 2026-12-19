import * as vscode from "vscode";
import {
  formatAbsolutePath,
  formatBashAbsolutePath,
  formatRelativePath,
} from "./copy-path";
import { copyEntry, pasteEntries } from "./file-actions";
import { getIndexPath, listTrackedFiles } from "./git";
import { toIncludedPath } from "./include-path";
import { IndexWatcher } from "./index-watcher";
import { buildTree, type TreeNode } from "./tree";

interface TreeEntry {
  node: TreeNode;
  root: vscode.Uri;
}

export function activate(context: vscode.ExtensionContext): void {
  const changes = new vscode.EventEmitter<void>();
  let roots: TreeEntry[] = [];
  let refreshId = 0;
  let displayedRoot: string | undefined;
  let displayedPaths = new Set<string>();
  let watchedRoot: string | undefined;
  let disposed = false;
  let enabled = false;
  let include: string[] = [];
  let activeSearch: vscode.CancellationTokenSource | undefined;

  const provider: vscode.TreeDataProvider<TreeEntry> = {
    onDidChangeTreeData: changes.event,
    getTreeItem({ node, root }) {
      const uri = vscode.Uri.joinPath(root, node.path);
      const item = new vscode.TreeItem(
        uri,
        node.kind === "folder"
          ? vscode.TreeItemCollapsibleState.Collapsed
          : vscode.TreeItemCollapsibleState.None,
      );
      item.id = `${node.kind}:${uri.toString()}`;
      item.label = node.name;
      if (node.kind === "file") {
        item.command = {
          command: "vscode.open",
          title: "Open File",
          arguments: [uri],
        };
      }
      return item;
    },
    getChildren(element) {
      if (!element) {
        return roots;
      }
      if (element.node.kind === "folder") {
        return element.node.children.map((node) => ({
          node,
          root: element.root,
        }));
      }
      return [];
    },
  };

  const view = vscode.window.createTreeView("gitFileExplorer", {
    treeDataProvider: provider,
  });
  const watcher = new IndexWatcher(() => void refresh("index"));

  function cancelSearch(): void {
    activeSearch?.cancel();
    activeSearch?.dispose();
    activeSearch = undefined;
  }

  async function refresh(
    source: "manual" | "focus" | "index" | "configuration",
  ): Promise<void> {
    if (disposed || !enabled) {
      return;
    }
    const id = ++refreshId;
    cancelSearch();
    const root = vscode.workspace.workspaceFolders?.[0]?.uri;
    const rootKey = root?.toString();
    const patterns = include;
    let paths = new Set<string>();
    let message: string | undefined;

    if (source !== "index" || watchedRoot !== rootKey) {
      watcher.start(undefined);
      let indexPath: string | undefined;
      if (root) {
        try {
          indexPath = await getIndexPath(root.fsPath);
        } catch {
          // Listing files will report the Git error in the view.
        }
      }
      if (disposed || !enabled || id !== refreshId) {
        return;
      }
      watcher.start(indexPath);
      watchedRoot = rootKey;
    }

    if (!root) {
      message = "Open a folder to browse tracked files.";
    } else {
      if (source === "manual") {
        view.message = "Loading tracked files...";
      }
      try {
        paths = new Set(await listTrackedFiles(root.fsPath));
      } catch (error) {
        message = error instanceof Error ? error.message : String(error);
      }

      if (disposed || !enabled || id !== refreshId) {
        return;
      }
      if (patterns.length > 0) {
        const search = new vscode.CancellationTokenSource();
        activeSearch = search;
        try {
          const result = await findIncludedFiles(root, patterns, search.token);
          for (const path of result.paths) {
            paths.add(path);
          }
          if (result.message) {
            message = message
              ? `${message}\n${result.message}`
              : result.message;
          }
        } finally {
          if (activeSearch === search) {
            activeSearch = undefined;
            search.dispose();
          }
        }
      }

      if (!message && paths.size === 0) {
        message =
          patterns.length > 0
            ? "No tracked or included files."
            : "No tracked files.";
      }
    }

    if (disposed || !enabled || id !== refreshId) {
      return;
    }
    if (view.message !== message) {
      view.message = message;
    }
    if (
      displayedRoot !== rootKey ||
      displayedPaths.size !== paths.size ||
      [...paths].some((path) => !displayedPaths.has(path))
    ) {
      roots = root ? buildTree([...paths]).map((node) => ({ node, root })) : [];
      displayedRoot = rootKey;
      displayedPaths = paths;
      changes.fire();
    }
  }

  function applyConfiguration(): void {
    const configuration = vscode.workspace.getConfiguration("gitFileExplorer");
    enabled = configuration.get<boolean>("enabled", false) === true;
    const configuredInclude = configuration.get<unknown>("include", []);
    include = Array.isArray(configuredInclude)
      ? configuredInclude.filter(
          (pattern): pattern is string =>
            typeof pattern === "string" && pattern.length > 0,
        )
      : [];

    if (enabled) {
      void refresh("configuration");
    } else {
      ++refreshId;
      cancelSearch();
      watcher.start(undefined);
      watchedRoot = undefined;
      displayedRoot = undefined;
      displayedPaths = new Set();
      view.message = undefined;
      if (roots.length > 0) {
        roots = [];
        changes.fire();
      }
    }
  }

  let focused = vscode.window.state.focused;
  context.subscriptions.push(
    new vscode.Disposable(() => {
      disposed = true;
      cancelSearch();
      watcher.dispose();
    }),
    changes,
    view,
    vscode.commands.registerCommand("gitFileExplorer.refresh", () =>
      refresh("manual"),
    ),
    vscode.commands.registerCommand(
      "gitFileExplorer.copy",
      (entry: TreeEntry) => copyEntry(entry),
    ),
    vscode.commands.registerCommand(
      "gitFileExplorer.paste",
      (entry: TreeEntry) => pasteEntries(entry, () => refresh("manual")),
    ),
    vscode.commands.registerCommand(
      "gitFileExplorer.copyPath",
      (entry: TreeEntry) => {
        const uri = vscode.Uri.joinPath(entry.root, entry.node.path);
        return vscode.env.clipboard.writeText(formatAbsolutePath(uri.fsPath));
      },
    ),
    vscode.commands.registerCommand(
      "gitFileExplorer.copyRelativePath",
      (entry: TreeEntry) =>
        vscode.env.clipboard.writeText(formatRelativePath(entry.node.path)),
    ),
    vscode.commands.registerCommand(
      "gitFileExplorer.copyPathBash",
      (entry: TreeEntry) => {
        const uri = vscode.Uri.joinPath(entry.root, entry.node.path);
        return vscode.env.clipboard.writeText(
          formatBashAbsolutePath(uri.fsPath),
        );
      },
    ),
    vscode.commands.registerCommand(
      "gitFileExplorer.copyRelativePathBash",
      (entry: TreeEntry) => vscode.env.clipboard.writeText(entry.node.path),
    ),
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration("gitFileExplorer")) {
        applyConfiguration();
      }
    }),
    vscode.window.onDidChangeWindowState((state) => {
      if (state.focused && !focused) {
        void refresh("focus");
      }
      focused = state.focused;
    }),
  );
  applyConfiguration();
}

async function findIncludedFiles(
  root: vscode.Uri,
  patterns: string[],
  token: vscode.CancellationToken,
): Promise<{ paths: Set<string>; message?: string }> {
  const paths = new Set<string>();
  let message: string | undefined;

  for (const pattern of patterns) {
    if (token.isCancellationRequested) {
      break;
    }
    try {
      const files = await vscode.workspace.findFiles(
        new vscode.RelativePattern(root, pattern),
        null,
        undefined,
        token,
      );
      if (token.isCancellationRequested) {
        break;
      }
      for (const file of files) {
        if (file.scheme === root.scheme && file.authority === root.authority) {
          const path = toIncludedPath(root.fsPath, file.fsPath);
          if (path !== undefined) {
            paths.add(path);
          }
        }
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      message ??= `Included file search failed (${pattern}): ${detail}`;
    }
  }

  return { paths, message };
}
