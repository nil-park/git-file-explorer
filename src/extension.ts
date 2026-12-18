import * as vscode from "vscode";

export function activate(context: vscode.ExtensionContext): void {
  const provider: vscode.TreeDataProvider<vscode.TreeItem> = {
    getTreeItem(element) {
      return element;
    },
    getChildren() {
      return [];
    },
  };

  context.subscriptions.push(
    vscode.window.registerTreeDataProvider("gitFileExplorer", provider),
  );
}
