import { watch, type FSWatcher } from "node:fs";
import { basename, dirname } from "node:path";

const DEBOUNCE_MS = 100;

export class IndexWatcher {
  private watcher?: FSWatcher;
  private timer?: NodeJS.Timeout;
  private disposed = false;

  constructor(private readonly onChange: () => void) {}

  start(indexPath: string | undefined): void {
    this.stop();
    if (this.disposed || !indexPath) {
      return;
    }

    const indexName = basename(indexPath);
    try {
      // Git replaces the index by renaming index.lock, so watch its parent directory.
      const watcher = watch(
        dirname(indexPath),
        { recursive: false },
        (_event, filename) => {
          if (
            this.watcher !== watcher ||
            (filename && filename !== indexName)
          ) {
            return;
          }
          clearTimeout(this.timer);
          this.timer = setTimeout(() => {
            this.timer = undefined;
            this.onChange();
          }, DEBOUNCE_MS);
        },
      );
      this.watcher = watcher;

      const onStop = () => {
        if (this.watcher === watcher) {
          this.stop();
        }
      };
      watcher.on("error", onStop);
      watcher.on("close", onStop);
    } catch {
      // The next focus or manual refresh can retry an unavailable watcher.
    }
  }

  dispose(): void {
    this.disposed = true;
    this.stop();
  }

  private stop(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    const watcher = this.watcher;
    this.watcher = undefined;
    watcher?.close();
  }
}
