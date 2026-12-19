import * as vscode from "vscode";
import {
  formatAbsolutePath,
  formatBashAbsolutePath,
  formatRelativePath,
} from "./copy-path";
import { copyEntry, pasteEntries } from "./file-actions";
import { getIndexPath, listTrackedFiles } from "./git";
import { findIncludedFiles } from "./include-search";
import { IndexWatcher } from "./index-watcher";
import { buildTree, type TreeNode } from "./tree";

const ALWAYS_INCLUDED_PATTERN = ".vscode/**";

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
  let cachedIncludedRoot: string | undefined;
  let cachedIncludedPaths = new Map<string, string[]>();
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

  function mergePaths(
    tracked: Set<string>,
    included: Map<string, string[]>,
  ): Set<string> {
    const merged = new Set(tracked);
    for (const found of included.values()) {
      for (const path of found) {
        merged.add(path);
      }
    }
    return merged;
  }

  function updateTree(
    nextRoot: vscode.Uri | undefined,
    nextRootKey: string | undefined,
    nextPaths: Set<string>,
  ): void {
    if (
      displayedRoot !== nextRootKey ||
      displayedPaths.size !== nextPaths.size ||
      [...nextPaths].some((path) => !displayedPaths.has(path))
    ) {
      roots = nextRoot
        ? buildTree([...nextPaths]).map((node) => ({ node, root: nextRoot }))
        : [];
      displayedRoot = nextRootKey;
      displayedPaths = nextPaths;
      changes.fire();
    }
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
    let trackedPaths = new Set<string>();
    let message: string | undefined;

    if (cachedIncludedRoot !== rootKey) {
      cachedIncludedRoot = rootKey;
      cachedIncludedPaths = new Map();
    }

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
      if (view.message !== message) {
        view.message = message;
      }
      updateTree(undefined, undefined, new Set());
      return;
    }

    if (source === "manual") {
      view.message = "Loading tracked files...";
    }
    try {
      trackedPaths = new Set(await listTrackedFiles(root.fsPath));
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }

    if (disposed || !enabled || id !== refreshId) {
      return;
    }
    if (message !== undefined) {
      if (view.message !== message) {
        view.message = message;
      }
    } else if (source === "manual") {
      view.message = undefined;
    }
    updateTree(root, rootKey, mergePaths(trackedPaths, cachedIncludedPaths));

    const pendingIncludedPaths = new Map<string, string[]>();
    const search = new vscode.CancellationTokenSource();
    activeSearch = search;
    let searchMessage: string | undefined;
    try {
      searchMessage = await findIncludedFiles(
        root,
        patterns,
        search.token,
        (pattern, found) => {
          if (disposed || !enabled || id !== refreshId) {
            return;
          }
          pendingIncludedPaths.set(pattern, found);
          if (found.length > 0) {
            const existing = cachedIncludedPaths.get(pattern) ?? [];
            cachedIncludedPaths.set(pattern, [
              ...new Set([...existing, ...found]),
            ]);
            updateTree(
              root,
              rootKey,
              mergePaths(trackedPaths, cachedIncludedPaths),
            );
          }
        },
      );
    } finally {
      if (activeSearch === search) {
        activeSearch = undefined;
        search.dispose();
      }
    }

    if (disposed || !enabled || id !== refreshId) {
      return;
    }
    if (searchMessage) {
      message = message ? `${message}\n${searchMessage}` : searchMessage;
    }
    cachedIncludedPaths = pendingIncludedPaths;
    const finalPaths = mergePaths(trackedPaths, cachedIncludedPaths);
    if (!message && finalPaths.size === 0) {
      message = "No tracked or included files.";
    }
    if (view.message !== message) {
      view.message = message;
    }
    updateTree(root, rootKey, finalPaths);
  }

  function applyConfiguration(): void {
    const configuration = vscode.workspace.getConfiguration("gitFileExplorer");
    enabled = configuration.get<boolean>("enabled", false) === true;
    const configuredInclude = configuration.get<unknown>("include", []);
    const configured = Array.isArray(configuredInclude)
      ? configuredInclude.filter(
          (pattern): pattern is string =>
            typeof pattern === "string" && pattern.length > 0,
        )
      : [];
    include = [
      ALWAYS_INCLUDED_PATTERN,
      ...new Set(
        configured.filter((pattern) => pattern !== ALWAYS_INCLUDED_PATTERN),
      ),
    ];
    const activePatterns = new Set(include);
    for (const pattern of cachedIncludedPaths.keys()) {
      if (!activePatterns.has(pattern)) {
        cachedIncludedPaths.delete(pattern);
      }
    }

    if (enabled) {
      void refresh("configuration");
    } else {
      ++refreshId;
      cancelSearch();
      watcher.start(undefined);
      watchedRoot = undefined;
      displayedRoot = undefined;
      displayedPaths = new Set();
      cachedIncludedRoot = undefined;
      cachedIncludedPaths = new Map();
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
