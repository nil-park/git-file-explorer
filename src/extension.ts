import * as vscode from "vscode";
import { getIndexPath, listTrackedFiles } from "./git";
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

  async function refresh(source: "manual" | "focus" | "index"): Promise<void> {
    if (disposed) {
      return;
    }
    const id = ++refreshId;
    const root = vscode.workspace.workspaceFolders?.[0]?.uri;
    const rootKey = root?.toString();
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
      if (disposed || id !== refreshId) {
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
        if (paths.size === 0) {
          message = "No tracked files.";
        }
      } catch (error) {
        message = error instanceof Error ? error.message : String(error);
      }
    }

    if (disposed || id !== refreshId) {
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

  let focused = vscode.window.state.focused;
  context.subscriptions.push(
    new vscode.Disposable(() => {
      disposed = true;
      watcher.dispose();
    }),
    changes,
    view,
    vscode.commands.registerCommand("gitFileExplorer.refresh", () =>
      refresh("manual"),
    ),
    vscode.window.onDidChangeWindowState((state) => {
      if (state.focused && !focused) {
        void refresh("focus");
      }
      focused = state.focused;
    }),
  );
  void refresh("manual");
}
