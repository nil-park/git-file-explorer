export function formatAbsolutePath(
  fsPath: string,
  platform: NodeJS.Platform = process.platform,
): string {
  if (platform === "win32") {
    return fsPath.replace(
      /^([a-z]):(?=[\\/])/,
      (_, drive: string) => `${drive.toUpperCase()}:`,
    );
  }
  return fsPath;
}

export function formatRelativePath(
  treePath: string,
  platform: NodeJS.Platform = process.platform,
): string {
  if (platform === "win32") {
    return treePath.replaceAll("/", "\\");
  }
  return treePath;
}

export function formatBashAbsolutePath(fsPath: string): string {
  const normalized = fsPath.replaceAll("\\", "/");
  return normalized.replace(
    /^([A-Za-z]):(?=\/|$)/,
    (_, drive: string) => `/${drive.toLowerCase()}`,
  );
}
