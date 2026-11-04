/**
 * Search and Ranking Service for Omnibox Link Search
 *
 * Responsibilities:
 * - Search link titles, domains, URLs, notes/descriptions, and folder names.
 * - Filter links by folder.
 * - Combined folder + keyword searches.
 * - Relevance ranking according to specification:
 *   1. Exact title match
 *   2. Exact folder match
 *   3. Title contains query
 *   4. Domain or URL match
 *   5. Description/note match
 * - Prioritize links belonging to targeted folder.
 * - Limit displayed suggestions (default: 5).
 */

import { parseCommand } from "./commandParser.js";

/**
 * Extracts a clean domain hostname from a URL.
 * e.g. "https://www.github.com/trending" -> "github.com"
 * @param {string} url
 * @returns {string}
 */
export function extractDomain(url) {
  if (!url) return "";
  try {
    const parsed = new URL(url.startsWith("http") ? url : `https://${url}`);
    return parsed.hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    const match = url.match(/^(?:https?:\/\/)?(?:www\.)?([^/\s:]+)/i);
    return match ? match[1].toLowerCase() : "";
  }
}

/**
 * Searches and ranks saved links based on parsed input.
 *
 * @param {string|Object} input - Raw input string or already-parsed command object
 * @param {Array} links - Array of saved link objects
 * @param {Array} folders - Array of saved folder objects
 * @param {Object} options - { maxResults: number }
 * @returns {Array} Ranked list of matching link suggestions (up to maxResults)
 */
export function searchLinks(input, links = [], folders = [], options = {}) {
  const maxResults = options.maxResults || 5;

  if (!Array.isArray(links) || links.length === 0) {
    return [];
  }

  // Create fast folder lookup map by ID
  const folderMap = new Map();
  if (Array.isArray(folders)) {
    for (const folder of folders) {
      if (folder && folder.id) {
        folderMap.set(folder.id, folder);
      }
    }
  }

  // Parse command if raw string passed
  const parsed =
    typeof input === "string" ? parseCommand(input, folders) : input;

  if (!parsed) {
    return [];
  }

  // 1. Handle Empty Query: return top recent links
  if (parsed.type === "empty") {
    return [...links]
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .slice(0, maxResults)
      .map((link) => formatResult(link, folderMap, 10));
  }

  const query = (parsed.query || "").trim().toLowerCase();
  const folderQuery = (parsed.folder || "").trim().toLowerCase();

  // Find target folders if a folder was identified
  const targetFolderIds = new Set();
  if (folderQuery) {
    for (const folder of folders) {
      const fNameLower = (folder.name || "").toLowerCase();
      if (
        fNameLower === folderQuery ||
        fNameLower.startsWith(folderQuery) ||
        folderQuery.startsWith(fNameLower)
      ) {
        targetFolderIds.add(folder.id);
      }
    }
  }

  // 2. Folder search with empty keyword (e.g. "//design" or "design")
  // Show links inside the matched folder(s)
  if (targetFolderIds.size > 0 && !query) {
    const folderLinks = links.filter((link) =>
      targetFolderIds.has(link.folderId)
    );

    if (folderLinks.length > 0) {
      return folderLinks
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        .slice(0, maxResults)
        .map((link) => formatResult(link, folderMap, 100));
    }
  }

  // 3. Score each link against query and folder constraints
  const scoredResults = [];
  const queryTokens = query.split(/\s+/).filter(Boolean);

  for (const link of links) {
    const folder = folderMap.get(link.folderId);
    const folderNameLower = (folder?.name || "").toLowerCase();
    const title = (link.title || "").trim();
    const titleLower = title.toLowerCase();
    const url = (link.url || "").trim();
    const urlLower = url.toLowerCase();
    const domain = extractDomain(url);
    const noteLower = (link.note || "").toLowerCase();
    const isTargetFolder = targetFolderIds.has(link.folderId);

    // If explicit folder search and link does not belong to folder, skip
    if (parsed.type === "explicit_folder_search" && !isTargetFolder) {
      continue;
    }

    let queryMatchScore = 0;

    if (query) {
      // 1. Exact Title Match
      if (titleLower === query) {
        queryMatchScore += 150;
      }
      // Title starts with query
      else if (titleLower.startsWith(query)) {
        queryMatchScore += 100;
      }
      // Word boundary match in title
      else if (new RegExp(`\\b${escapeRegExp(query)}`, "i").test(titleLower)) {
        queryMatchScore += 85;
      }
      // 3. Title contains query
      else if (titleLower.includes(query)) {
        queryMatchScore += 65;
      }

      // 2. Exact Folder Match (when folder wasn't already isolated by parser)
      if (!isTargetFolder) {
        if (folderNameLower === query) {
          queryMatchScore += 120;
        } else if (folderNameLower.includes(query)) {
          queryMatchScore += 40;
        }
      }

      // 4. Domain / URL Match
      if (domain === query) {
        queryMatchScore += 95;
      } else if (domain.startsWith(query)) {
        queryMatchScore += 70;
      } else if (domain.includes(query)) {
        queryMatchScore += 50;
      } else if (urlLower.includes(query)) {
        queryMatchScore += 35;
      }

      // 5. Description / Note Match
      if (noteLower.includes(query)) {
        queryMatchScore += 30;
      }

      // Multi-word token coverage bonus
      if (queryTokens.length > 1) {
        const fullText = `${titleLower} ${domain} ${urlLower} ${noteLower} ${folderNameLower}`;
        const allTokensMatch = queryTokens.every((token) =>
          fullText.includes(token)
        );
        if (allTokensMatch) {
          queryMatchScore += 35;
        }
      }

      // When a query is present, link must match the query
      if (queryMatchScore === 0) {
        continue;
      }
    }

    let score = queryMatchScore;

    // Bonus for matching identified folder
    if (isTargetFolder) {
      score += 100;
    }

    // Only include results that have a positive score
    if (score > 0) {
      // Recency tie-breaker: tiny fraction based on creation timestamp
      const recencyBoost = link.createdAt ? link.createdAt / 1e13 : 0;
      scoredResults.push({
        link,
        score: score + recencyBoost,
        folder,
        domain,
      });
    }
  }

  // Sort descending by score
  scoredResults.sort((a, b) => b.score - a.score);

  return scoredResults
    .slice(0, maxResults)
    .map(({ link, score, folder, domain }) => ({
      id: link.id,
      title: link.title || domain || "Untitled Link",
      url: link.url,
      domain: domain,
      folderName: folder?.name || "",
      folderColor: folder?.color || "",
      note: link.note || "",
      score: Math.round(score),
    }));
}

function formatResult(link, folderMap, score = 0) {
  const folder = folderMap.get(link.folderId);
  const domain = extractDomain(link.url);
  return {
    id: link.id,
    title: link.title || domain || "Untitled Link",
    url: link.url,
    domain: domain,
    folderName: folder?.name || "",
    folderColor: folder?.color || "",
    note: link.note || "",
    score: score,
  };
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const searchService = {
  extractDomain,
  searchLinks,
};

export default searchService;
