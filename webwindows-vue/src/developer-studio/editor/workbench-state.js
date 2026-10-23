/** Compute a tab operation without mutating the current workbench state. */
export function closeEditorTabs(openFiles, activeFile, path, mode = "one") {
  const tabs = [...openFiles];
  const current = tabs.includes(activeFile) ? activeFile : (tabs[0] || "");
  if (mode === "all") return { openFiles: [], activeFile: "" };
  if (mode !== "one" && mode !== "others") throw new RangeError(`Unknown tab close mode: ${mode}`);

  const index = tabs.indexOf(path);
  if (index < 0) return { openFiles: tabs, activeFile: current };
  if (mode === "others") return { openFiles: [path], activeFile: path };

  tabs.splice(index, 1);
  return {
    openFiles: tabs,
    activeFile: current === path ? (tabs[index] || tabs[index - 1] || "") : current
  };
}

/** Return the next active path, wrapping at either end of the tab list. */
export function cycleEditorTab(openFiles, activeFile, direction = 1) {
  if (!openFiles.length) return "";
  const index = openFiles.indexOf(activeFile);
  if (index < 0) return direction < 0 ? openFiles[openFiles.length - 1] : openFiles[0];
  const step = direction < 0 ? -1 : 1;
  return openFiles[(index + step + openFiles.length) % openFiles.length];
}

/**
 * Serialize writes for each project/file pair. Callbacks receive the values
 * captured at enqueue time, allowing the caller to compare its current revision
 * before clearing an unsaved indicator. Failed writes do not call onSaved and
 * do not prevent a later write for the same file.
 */
export function createSaveCoordinator({ write, onSaved = () => {} }) {
  if (typeof write !== "function" || typeof onSaved !== "function") {
    throw new TypeError("Save coordinator callbacks must be functions.");
  }
  const pending = new Map();

  return {
    save({ projectId, path, text, revision }) {
      const captured = Object.freeze({ projectId, path, text, revision });
      const key = JSON.stringify([projectId, path]);
      const previous = pending.get(key) || Promise.resolve();
      const operation = previous.catch(() => {}).then(async () => {
        const result = await write(captured);
        await onSaved(captured);
        return result;
      });
      pending.set(key, operation);
      const release = () => {
        if (pending.get(key) === operation) pending.delete(key);
      };
      operation.then(release, release);
      return operation;
    }
  };
}
