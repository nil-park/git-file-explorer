import { spawn } from "node:child_process";
import { resolve as resolvePath } from "node:path";

export async function listTrackedFiles(directory: string): Promise<string[]> {
  const output = await runGit(directory, ["ls-files", "--cached", "-z"]);
  return output.split("\0").filter((path) => path.length > 0);
}

export async function getIndexPath(directory: string): Promise<string> {
  const output = await runGit(directory, [
    "rev-parse",
    "--path-format=absolute",
    "--git-path",
    "index",
  ]);
  return output.replace(/\r?\n$/, "");
}

function runGit(directory: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    // Use the extension directory for executable lookup so the opened folder cannot shadow Git on Windows.
    const git = spawn("git", ["-C", resolvePath(directory), ...args], {
      cwd: __dirname,
      env: { ...process.env, LC_ALL: "C" },
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    let stdout = "";
    let stderr = "";

    git.stdout.setEncoding("utf8").on("data", (chunk: string) => {
      stdout += chunk;
    });
    git.stderr.setEncoding("utf8").on("data", (chunk: string) => {
      stderr += chunk;
    });
    git.once("error", (error) => {
      reject(new Error(`Could not start Git: ${error.message}`));
    });
    git.once("close", (code) => {
      if (code === 0) {
        resolve(stdout);
      } else if (stderr.includes("not a git repository")) {
        reject(new Error("The folder is not in a Git repository."));
      } else {
        const detail = stderr.trim().split(/\r?\n/, 1)[0];
        reject(new Error(detail ? `Git failed: ${detail}` : "Git failed."));
      }
    });
  });
}
