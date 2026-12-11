/* BLOODWORLD : SURVIVAL v0.38 — local save backup manager */
(() => {
  "use strict";
  const FORMAT = "BLOODWORLD_SAVE_BACKUP";
  const VERSION = 1;
  const PREFIX = "bw_";
  const MAX_FILE_BYTES = 2 * 1024 * 1024;
  const MAX_KEYS = 100;
  const MAX_VALUE_LENGTH = 500000;

  function collect(storage = localStorage) {
    const entries = {};
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (typeof key === "string" && key.startsWith(PREFIX)) {
        const value = storage.getItem(key);
        if (typeof value === "string") entries[key] = value;
      }
    }
    return entries;
  }

  function createBackup(storage = localStorage) {
    return {
      format: FORMAT,
      version: VERSION,
      createdAt: new Date().toISOString(),
      entries: collect(storage)
    };
  }

  function validateBackup(input) {
    let backup = input;
    if (typeof input === "string") {
      if (new Blob([input]).size > MAX_FILE_BYTES) return { ok: false, error: "ファイルが大きすぎます。2MB以下のバックアップを選んでください。" };
      try { backup = JSON.parse(input); }
      catch (_) { return { ok: false, error: "JSON形式を読み取れませんでした。" }; }
    }
    if (!backup || typeof backup !== "object" || Array.isArray(backup) || backup.format !== FORMAT || backup.version !== VERSION) {
      return { ok: false, error: "BLOODWORLDの対応バックアップ形式ではありません。" };
    }
    const entries = backup.entries;
    if (!entries || typeof entries !== "object" || Array.isArray(entries)) return { ok: false, error: "セーブデータ領域が見つかりません。" };
    const pairs = Object.entries(entries);
    if (pairs.length > MAX_KEYS || pairs.some(([key, value]) => !/^bw_[a-zA-Z0-9_]+$/.test(key) || typeof value !== "string" || value.length > MAX_VALUE_LENGTH)) {
      return { ok: false, error: "データ構造または保存項目が不正です。" };
    }
    return { ok: true, pairs };
  }

  function restoreBackup(input, storage = localStorage) {
    const validation = validateBackup(input);
    if (!validation.ok) throw new Error(validation.error);
    const previous = new Map(validation.pairs.map(([key]) => [key, storage.getItem(key)]));
    try {
      for (const [key, value] of validation.pairs) storage.setItem(key, value);
    } catch (writeError) {
      for (const [key, value] of previous) {
        try {
          if (value === null) storage.removeItem(key);
          else storage.setItem(key, value);
        } catch (rollbackError) {
          console.warn("BLOODWORLD save rollback incomplete:", rollbackError);
        }
      }
      throw writeError;
    }
    return validation.pairs.length;
  }

  function downloadBackup(backup, doc = document, urlApi = URL) {
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = urlApi.createObjectURL(blob);
    const anchor = doc.createElement("a");
    anchor.href = url;
    anchor.download = `bloodworld-save-${new Date().toISOString().slice(0, 10)}.json`;
    doc.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => urlApi.revokeObjectURL(url), 1500);
    return anchor.download;
  }

  window.BWSaveManager = { collect, createBackup, validateBackup, restoreBackup, downloadBackup };
})();
