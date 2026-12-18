export interface FileNode {
  kind: "file";
  name: string;
  path: string;
}

export interface FolderNode {
  kind: "folder";
  name: string;
  path: string;
  children: TreeNode[];
}

export type TreeNode = FileNode | FolderNode;

export function buildTree(paths: readonly string[]): TreeNode[] {
  const roots: TreeNode[] = [];
  const folders = new Map<string, FolderNode>();
  const seen = new Set<string>();

  for (const path of paths) {
    if (!path || seen.has(path)) {
      continue;
    }
    seen.add(path);

    const parts = path.split("/");
    const name = parts[parts.length - 1];
    let children = roots;
    let folderPath = "";

    for (const part of parts.slice(0, -1)) {
      folderPath = folderPath ? `${folderPath}/${part}` : part;
      let folder = folders.get(folderPath);
      if (!folder) {
        folder = { kind: "folder", name: part, path: folderPath, children: [] };
        folders.set(folderPath, folder);
        children.push(folder);
      }
      children = folder.children;
    }

    children.push({ kind: "file", name, path });
  }

  roots.sort(compareNodes);
  for (const folder of folders.values()) {
    folder.children.sort(compareNodes);
  }
  return roots;
}

function compareNodes(left: TreeNode, right: TreeNode): number {
  if (left.kind !== right.kind) {
    return left.kind === "folder" ? -1 : 1;
  }
  return left.name.localeCompare(right.name);
}
