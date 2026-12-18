import * as vscode from "vscode";
import { listTrackedFiles } from "./git";
import { buildTree, type TreeNode } from "./tree";

interface TreeEntry {
  node: TreeNode;
  root: vscode.Uri;
}

export function activate(context: vscode.ExtensionContext): void {
  const changes = new vscode.EventEmitter<void>();
  let roots: TreeEntry[] = [];
  let refreshId = 0;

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

  async function refresh(): Promise<void> {
    const id = ++refreshId;
    const root = vscode.workspace.workspaceFolders?.[0]?.uri;
    let nextRoots: TreeEntry[] = [];
    let message: string | undefined;

    if (!root) {
      message = "Open a folder to browse tracked files.";
    } else {
      view.message = "Loading tracked files...";
      try {
        const paths = await listTrackedFiles(root.fsPath);
        nextRoots = buildTree(paths).map((node) => ({ node, root }));
        if (nextRoots.length === 0) {
          message = "No tracked files.";
        }
      } catch (error) {
        message = error instanceof Error ? error.message : String(error);
      }
    }

    if (id === refreshId) {
      roots = nextRoots;
      view.message = message;
      changes.fire();
    }
  }

  context.subscriptions.push(
    changes,
    view,
    vscode.commands.registerCommand("gitFileExplorer.refresh", refresh),
  );
  void refresh();
}
