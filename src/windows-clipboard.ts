import { spawn } from "node:child_process";
import { win32 } from "node:path";
import { parseCodeFileList, type ParsedCodeFileList } from "./clipboard-data";

const CLIPBOARD_PATH_ENV = "GFE_CLIPBOARD_PATH";
const CLIPBOARD_URI_ENV = "GFE_CLIPBOARD_URI";

export type ClipboardFilesResult =
  | { kind: "empty" }
  | { kind: "paths"; paths: string[] }
  | ({ kind: "uris" } & ParsedCodeFileList);

export async function setClipboardFile(
  filePath: string,
  fileUri: string,
): Promise<void> {
  // Include Explorer's FileDropList and VS Code's internal "code/file-list" format in one SetDataObject call
  // so both Windows Explorer and VS Code Explorer's Paste action stay enabled.
  const script =
    "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; " +
    "$ErrorActionPreference = 'Stop'; " +
    "Add-Type -AssemblyName System.Windows.Forms; " +
    "$dataObject = New-Object System.Windows.Forms.DataObject; " +
    "$dropList = New-Object System.Collections.Specialized.StringCollection; " +
    `[void]$dropList.Add($env:${CLIPBOARD_PATH_ENV}); ` +
    "$dataObject.SetFileDropList($dropList); " +
    `$bytes = [System.Text.Encoding]::UTF8.GetBytes($env:${CLIPBOARD_URI_ENV}); ` +
    "$stream = New-Object System.IO.MemoryStream (,$bytes); " +
    "try { " +
    "$dataObject.SetData('code/file-list', $false, $stream); " +
    "[System.Windows.Forms.Clipboard]::SetDataObject($dataObject, $true) " +
    "} finally { $stream.Dispose() }";
  await runPowerShell(script, {
    [CLIPBOARD_PATH_ENV]: filePath,
    [CLIPBOARD_URI_ENV]: fileUri,
  });
}

export async function getClipboardFiles(): Promise<ClipboardFilesResult> {
  // Read FileDropList first, then fall back to VS Code's internal "code/file-list" UTF-8 URI list format.
  const script =
    "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; " +
    "$ErrorActionPreference = 'Stop'; " +
    "Add-Type -AssemblyName System.Windows.Forms; " +
    "$dropList = [System.Windows.Forms.Clipboard]::GetFileDropList(); " +
    "if ($null -ne $dropList -and $dropList.Count -gt 0) { " +
    "$paths = @($dropList | ForEach-Object { $_ }); " +
    "ConvertTo-Json -InputObject @{ kind = 'paths'; items = $paths } -Compress " +
    "} else { " +
    "$raw = [System.Windows.Forms.Clipboard]::GetData('code/file-list'); " +
    "if ($raw -is [System.IO.MemoryStream]) { " +
    "$base64 = [Convert]::ToBase64String($raw.ToArray()); " +
    "ConvertTo-Json -InputObject @{ kind = 'codeFileList'; data = $base64 } -Compress " +
    "} elseif ($raw -is [byte[]]) { " +
    "$base64 = [Convert]::ToBase64String($raw); " +
    "ConvertTo-Json -InputObject @{ kind = 'codeFileList'; data = $base64 } -Compress " +
    '} else { \'{"kind":"empty"}\' } }';
  const output = (await runPowerShell(script)).trim();
  if (!output) {
    return { kind: "empty" };
  }
  const parsed: unknown = JSON.parse(output);
  if (typeof parsed !== "object" || parsed === null || !("kind" in parsed)) {
    throw new Error("Unexpected clipboard response from PowerShell.");
  }
  const response = parsed as {
    kind: unknown;
    items?: unknown;
    data?: unknown;
  };
  if (response.kind === "empty") {
    return { kind: "empty" };
  }
  if (response.kind === "paths" && Array.isArray(response.items)) {
    return {
      kind: "paths",
      paths: response.items.filter(
        (entry): entry is string => typeof entry === "string",
      ),
    };
  }
  if (response.kind === "codeFileList" && typeof response.data === "string") {
    return {
      kind: "uris",
      ...parseCodeFileList(Buffer.from(response.data, "base64")),
    };
  }
  throw new Error("Unexpected clipboard response from PowerShell.");
}

function getPowerShellExecutable(): string {
  const systemRoot = process.env.SystemRoot ?? process.env.SYSTEMROOT;
  if (systemRoot) {
    return win32.join(
      systemRoot,
      "System32",
      "WindowsPowerShell",
      "v1.0",
      "powershell.exe",
    );
  }
  return "powershell.exe";
}

function createPowerShellEnv(extraEnv: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  // Strip PSModulePath case-insensitively so VS Code launched from PowerShell 7 does not break Windows PowerShell 5.1.
  for (const [key, value] of Object.entries(process.env)) {
    if (key.toLowerCase() !== "psmodulepath") {
      env[key] = value;
    }
  }
  return { ...env, ...extraEnv };
}

function runPowerShell(
  script: string,
  extraEnv: NodeJS.ProcessEnv = {},
): Promise<string> {
  return new Promise((resolve, reject) => {
    const executable = getPowerShellExecutable();
    // Use the extension directory and SystemRoot path so the opened folder cannot shadow PowerShell.
    const child = spawn(
      executable,
      ["-NoProfile", "-NonInteractive", "-STA", "-Command", script],
      {
        cwd: __dirname,
        env: createPowerShellEnv(extraEnv),
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
      },
    );
    let stdout = "";
    let stderr = "";

    child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.setEncoding("utf8").on("data", (chunk: string) => {
      stderr += chunk;
    });
    child.once("error", (error) => {
      reject(new Error(`Could not start Windows PowerShell: ${error.message}`));
    });
    child.once("close", (code) => {
      if (code === 0) {
        resolve(stdout);
      } else {
        const detail = stderr.trim().split(/\r?\n/, 1)[0];
        reject(
          new Error(
            detail
              ? `Windows PowerShell failed: ${detail}`
              : "Windows PowerShell failed.",
          ),
        );
      }
    });
  });
}
