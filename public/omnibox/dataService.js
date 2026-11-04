/**
 * Data Service for Omnibox Link Search
 *
 * Responsibilities:
 * - Retrieve user's saved links and folders from storage.
 * - Cache frequently accessed data in memory for instantaneous omnibox queries.
 * - Listen to storage change events to keep cached data in sync.
 * - Never mutate or overwrite storage keys.
 */

/* global chrome */

let cachedFolders = null;
let cachedLinks = null;
let isInitialized = false;

/**
 * Reads folders and links from storage (chrome.storage.local or fallback).
 * Never mutates storage.
 */
async function fetchFromStorage() {
  return new Promise((resolve) => {
    if (typeof chrome !== "undefined" && chrome?.storage?.local) {
      chrome.storage.local.get(["blocksave_folders", "blocksave_links"], (res) => {
        resolve({
          folders: Array.isArray(res?.blocksave_folders) ? res.blocksave_folders : [],
          links: Array.isArray(res?.blocksave_links) ? res.blocksave_links : [],
        });
      });
    } else {
      // Fallback for non-extension environments (e.g. testing)
      try {
        const rawFolders = localStorage.getItem("blocksave_folders");
        const rawLinks = localStorage.getItem("blocksave_links");
        resolve({
          folders: rawFolders ? JSON.parse(rawFolders) : [],
          links: rawLinks ? JSON.parse(rawLinks) : [],
        });
      } catch {
        resolve({ folders: [], links: [] });
      }
    }
  });
}

/**
 * Initializes the data cache and sets up listeners for storage updates.
 */
export async function initDataService() {
  if (isInitialized) return;

  const data = await fetchFromStorage();
  cachedFolders = data.folders;
  cachedLinks = data.links;
  isInitialized = true;

  // Keep cache synchronized when user adds/edits links or folders in the React UI
  if (typeof chrome !== "undefined" && chrome?.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local") return;

      if (changes.blocksave_folders) {
        cachedFolders = Array.isArray(changes.blocksave_folders.newValue)
          ? changes.blocksave_folders.newValue
          : [];
      }
      if (changes.blocksave_links) {
        cachedLinks = Array.isArray(changes.blocksave_links.newValue)
          ? changes.blocksave_links.newValue
          : [];
      }
    });
  }
}

/**
 * Returns the cached folders list, loading if not yet loaded.
 * @returns {Promise<Array>}
 */
export async function getFolders() {
  if (!isInitialized || cachedFolders === null) {
    await initDataService();
  }
  return cachedFolders || [];
}

/**
 * Returns the cached links list, loading if not yet loaded.
 * @returns {Promise<Array>}
 */
export async function getLinks() {
  if (!isInitialized || cachedLinks === null) {
    await initDataService();
  }
  return cachedLinks || [];
}

/**
 * Forces a refresh of the cache from storage.
 */
export async function refreshCache() {
  const data = await fetchFromStorage();
  cachedFolders = data.folders;
  cachedLinks = data.links;
  return { folders: cachedFolders, links: cachedLinks };
}

export const dataService = {
  initDataService,
  getFolders,
  getLinks,
  refreshCache,
};

export default dataService;
