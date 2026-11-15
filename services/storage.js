// Unified storage service using chrome.storage.local with browser dev fallback

/* global chrome */

export const storage = {
  get: (keys) => {
    return new Promise((resolve) => {
      if (typeof chrome !== "undefined" && chrome?.storage?.local) {
        chrome.storage.local.get(keys, (res) => resolve(res || {}));
      } else {
        // Fallback for standalone vite preview / development environment
        try {
          const res = {};
          for (const key of keys) {
            const val = localStorage.getItem(key);
            if (val !== null) res[key] = JSON.parse(val);
          }
          resolve(res);
        } catch {
          resolve({});
        }
      }
    });
  },
  set: (data) => {
    return new Promise((resolve) => {
      if (typeof chrome !== "undefined" && chrome?.storage?.local) {
        chrome.storage.local.set(data, () => resolve());
      } else {
        // Fallback for standalone vite preview / development environment
        try {
          for (const [key, val] of Object.entries(data)) {
            localStorage.setItem(key, JSON.stringify(val));
          }
        } catch {
          // ignore
        }
        resolve();
      }
    });
  },
};

export async function getStoredFolders() {
  const data = await storage.get(["blocksave_folders"]);
  return data.blocksave_folders || null;
}

export async function saveStoredFolders(folders) {
  return storage.set({ blocksave_folders: folders });
}

export async function getStoredLinks() {
  const data = await storage.get(["blocksave_links"]);
  return data.blocksave_links || null;
}

export async function saveStoredLinks(links) {
  return storage.set({ blocksave_links: links });
}

export async function getStoredNotes() {
  const data = await storage.get(["blocksave_notes"]);
  return data.blocksave_notes || null;
}

export async function saveStoredNotes(notes) {
  return storage.set({ blocksave_notes: notes });
}

export default storage;

