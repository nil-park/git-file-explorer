import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { EventEmitter, once } from "node:events";
import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, normalize } from "node:path";
import test from "node:test";
import { getIndexPath, listTrackedFiles } from "../out/git.js";
import { IndexWatcher } from "../out/index-watcher.js";

test(
  "observes Git index replacements from repeated add and rm",
  { timeout: 15000 },
  async (t) => {
    const temporaryRoot = await realpath(tmpdir());
    const repository = await mkdtemp(join(temporaryRoot, "git-file-explorer-"));
    assert.equal(dirname(repository), temporaryRoot);

    const changes = new EventEmitter();
    const watcher = new IndexWatcher(() => changes.emit("change"));
    t.after(async () => {
      watcher.dispose();
      await rm(repository, { recursive: true, force: true, maxRetries: 3 });
    });

    const git = (...args) =>
      execFileSync("git", ["-C", repository, ...args], { stdio: "pipe" });
    git("init", "--quiet");
    const folder = join(repository, "subfolder");
    await mkdir(folder);
    await writeFile(
      join(folder, "untracked.txt"),
      "Keep the folder after git rm",
    );
    const indexPath = await getIndexPath(folder);
    assert.equal(normalize(indexPath), join(repository, ".git", "index"));
    watcher.start(indexPath);

    for (const name of ["first.txt", "second.txt"]) {
      await writeFile(join(folder, name), name);
      const added = once(changes, "change");
      git("add", "--", `subfolder/${name}`);
      await added;
      assert.deepEqual(await listTrackedFiles(folder), [name]);

      const removed = once(changes, "change");
      git("rm", "--force", "--", `subfolder/${name}`);
      await removed;
      assert.deepEqual(await listTrackedFiles(folder), []);
    }
  },
);
