/* Community media adapter: IndexedDB on this device, sample seeds, validation.
   shortcut: IndexedDB stands in for a real backend; replace the bodies of
   list/add/remove/toggleLike/reset with HTTP API calls when the backend ships
   and the UI stays unchanged. */
(function () {
  const DN = window.DN = window.DN || {};
  const DB_NAME = "damnay-media";
  const STORE = "items";

  const LIMITS = {
    meme: {
      max: 8 * 1024 * 1024,
      maxLabel: "8 MB",
      mimes: ["image/png", "image/jpeg", "image/webp", "image/gif"],
      exts: [".png", ".jpg", ".jpeg", ".webp", ".gif"],
      accept: "image/png,image/jpeg,image/webp,image/gif"
    },
    audio: {
      max: 25 * 1024 * 1024,
      maxLabel: "25 MB",
      mimes: ["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/wave", "audio/ogg", "audio/mp4", "audio/m4a", "audio/x-m4a"],
      exts: [".mp3", ".wav", ".ogg", ".m4a"],
      accept: "audio/mpeg,audio/wav,audio/ogg,audio/mp4,.mp3,.wav,.ogg,.m4a"
    },
    video: {
      max: 80 * 1024 * 1024,
      maxLabel: "80 MB",
      mimes: ["video/mp4", "video/webm", "video/ogg"],
      exts: [".mp4", ".webm", ".ogg"],
      accept: "video/mp4,video/webm,video/ogg,.mp4,.webm,.ogg"
    }
  };

  const SEEDS = [
    {
      id: "seed-meme-1",
      kind: "meme",
      seed: true,
      title: { vi: "Họp nhóm lúc 9h tối", en: "Group call at 9 pm" },
      description: { vi: "“Nhanh thôi, 15 phút là xong.”", en: "“Just 15 minutes,” they said." },
      author: { vi: "Đám Này", en: "Đám Này" },
      createdAt: "2026-12-20T13:00:00.000Z",
      likes: 12,
      liked: false,
      src: "media/samples/meme-1.svg",
      mime: "image/svg+xml"
    },
    {
      id: "seed-meme-2",
      kind: "meme",
      seed: true,
      title: { vi: "Deadline là gợi ý thôi", en: "Deadlines are just suggestions" },
      description: { vi: "Tiến độ dự án: 12%.", en: "Project progress: 12%." },
      author: { vi: "Đám Này", en: "Đám Này" },
      createdAt: "2026-12-19T09:00:00.000Z",
      likes: 9,
      liked: false,
      src: "media/samples/meme-2.svg",
      mime: "image/svg+xml"
    },
    {
      id: "seed-meme-3",
      kind: "meme",
      seed: true,
      title: { vi: "Ai cũng hứa sẽ ngủ sớm", en: "Everyone promises an early night" },
      description: { vi: "01:37 sáng.", en: "1:37 am." },
      author: { vi: "Đám Này", en: "Đám Này" },
      createdAt: "2026-12-18T18:30:00.000Z",
      likes: 15,
      liked: false,
      src: "media/samples/meme-3.svg",
      mime: "image/svg+xml"
    },
    {
      id: "seed-audio-1",
      kind: "audio",
      seed: true,
      title: { vi: "Tiếng chuông Đám Này", en: "Đám Này chime" },
      description: { vi: "Đoạn âm thanh mẫu ngắn.", en: "Short sample sound." },
      author: { vi: "Đám Này", en: "Đám Này" },
      createdAt: "2026-12-17T08:00:00.000Z",
      likes: 5,
      liked: false,
      src: "media/samples/chime.wav",
      mime: "audio/wav"
    }
  ];

  let dbPromise = null;
  let readyPromise = null;

  function hasIDB() {
    return typeof indexedDB !== "undefined";
  }

  function seedList(kind) {
    return SEEDS.filter((s) => !kind || s.kind === kind).map((s) => ({ ...s }));
  }

  function openDB() {
    if (!hasIDB()) return Promise.reject(new Error("IndexedDB unavailable"));
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE)) {
            const store = db.createObjectStore(STORE, { keyPath: "id" });
            store.createIndex("kind", "kind", { unique: false });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error("IndexedDB open failed"));
      } catch (err) {
        reject(err);
      }
    }).catch((err) => {
      dbPromise = null;
      throw err;
    });
    return dbPromise;
  }

  function reqP(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("IndexedDB request failed"));
    });
  }

  function txDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("IndexedDB transaction failed"));
      tx.onabort = () => reject(tx.error || new Error("IndexedDB transaction aborted"));
    });
  }

  async function ensureSeeds(db) {
    const count = await reqP(db.transaction(STORE, "readonly").objectStore(STORE).count());
    if (count > 0) return;
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    SEEDS.forEach((item) => store.put({ ...item }));
    await txDone(tx);
  }

  function ready() {
    if (!hasIDB()) return Promise.reject(new Error("IndexedDB unavailable"));
    if (!readyPromise) {
      readyPromise = openDB()
        .then(async (db) => {
          await ensureSeeds(db);
          return db;
        })
        .catch((err) => {
          readyPromise = null;
          dbPromise = null;
          throw err;
        });
    }
    return readyPromise;
  }

  function sortItems(rows) {
    return rows.sort((a, b) => {
      if (Boolean(a.seed) !== Boolean(b.seed)) return Number(a.seed) - Number(b.seed);
      const byDate = String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
      return byDate || String(a.id).localeCompare(String(b.id));
    });
  }

  async function list(kind) {
    if (!hasIDB()) return seedList(kind);
    try {
      const db = await ready();
      const tx = db.transaction(STORE, "readonly");
      const store = tx.objectStore(STORE);
      const req = kind ? store.index("kind").getAll(kind) : store.getAll();
      const rows = await reqP(req);
      return sortItems(rows);
    } catch (_) {
      return seedList(kind);
    }
  }

  async function getItem(db, id) {
    return reqP(db.transaction(STORE, "readonly").objectStore(STORE).get(id));
  }

  async function add(kind, data) {
    if (!LIMITS[kind]) throw new Error("Unknown media kind");
    const db = await ready();
    const file = data.file;
    const item = {
      id: "media-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8),
      kind,
      title: String(data.title || "").trim(),
      description: String(data.description || "").trim(),
      author: String(data.author || "").trim(),
      createdAt: new Date().toISOString(),
      likes: 0,
      liked: false,
      seed: false,
      blob: file,
      mime: String(file.type || ""),
      size: Number(file.size) || 0,
      name: String(file.name || "")
    };
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(item);
    await txDone(tx);
    return item;
  }

  async function remove(id) {
    const db = await ready();
    const item = await getItem(db, id);
    if (!item) return false;
    if (item.seed) throw new Error("Sample items cannot be deleted");
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    await txDone(tx);
    return true;
  }

  async function toggleLike(id) {
    const db = await ready();
    const item = await getItem(db, id);
    if (!item) throw new Error("Item not found");
    item.liked = !item.liked;
    item.likes = Math.max(0, (Number(item.likes) || 0) + (item.liked ? 1 : -1));
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(item);
    await txDone(tx);
    return item;
  }

  async function reset() {
    if (!hasIDB()) return;
    const db = await ready();
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    store.clear();
    SEEDS.forEach((item) => store.put({ ...item }));
    await txDone(tx);
  }

  function validate(kind, file, fields) {
    const cfg = LIMITS[kind];
    const errors = {};
    if (!cfg) return errors;
    if (!file) {
      errors.file = { key: "media.err.file" };
    } else {
      const mime = String(file.type || "").toLowerCase();
      const match = String(file.name || "").toLowerCase().match(/\.[a-z0-9]+$/);
      const ext = match ? match[0] : "";
      const typeOk = cfg.mimes.includes(mime) || (!mime && cfg.exts.includes(ext));
      if (!typeOk) errors.file = { key: "media.err.type." + kind };
      else if ((Number(file.size) || 0) > cfg.max) errors.file = { key: "media.err.size", vars: { max: cfg.maxLabel } };
    }
    const values = fields || {};
    const title = String(values.title || "").trim();
    if (title.length < 3 || title.length > 80) errors.title = { key: "media.err.title" };
    if (String(values.description || "").trim().length > 200) errors.desc = { key: "media.err.desc" };
    if (String(values.author || "").trim().length > 40) errors.author = { key: "media.err.author" };
    return errors;
  }

  DN.media = {
    available: hasIDB,
    limits: LIMITS,
    seeds: SEEDS,
    list,
    add,
    remove,
    toggleLike,
    reset,
    validate
  };
})();
