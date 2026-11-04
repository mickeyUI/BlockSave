/**
 * Omnibox Controller
 *
 * Coordinates Chrome Omnibox API events with the Data Service,
 * Command Parser, and Search Service.
 *
 * Events:
 * - chrome.omnibox.onInputStarted
 * - chrome.omnibox.onInputChanged
 * - chrome.omnibox.onInputEntered
 * - chrome.omnibox.setDefaultSuggestion
 */

/* global chrome */

import { getFolders, getLinks, initDataService } from "./dataService.js";
import { parseCommand } from "./commandParser.js";
import { searchLinks } from "./searchService.js";

/**
 * Escapes characters for Chrome Omnibox XML syntax.
 * Chrome Omnibox descriptions ONLY allow <match>, <dim>, and <url> tags.
 * All other & < > " ' characters must be XML-escaped.
 */
export function escapeXml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Wraps occurrences of the query inside <match> tags.
 */
export function highlightMatch(text, query) {
  if (!text) return "";
  const escapedText = escapeXml(text);
  if (!query || !query.trim()) return escapedText;

  const trimmedQuery = query.trim();
  const escapedQuery = escapeXml(trimmedQuery);
  const regex = new RegExp(`(${escapeRegExp(escapedQuery)})`, "gi");

  return escapedText.replace(regex, "<match>$1</match>");
}

/**
 * Formats a search result item into a Chrome Omnibox suggestion object.
 */
export function formatSuggestion(item, query = "") {
  const titleXml = highlightMatch(item.title, query);
  const domainXml = item.domain ? `<url>${escapeXml(item.domain)}</url>` : "";
  const folderXml = item.folderName
    ? `<dim>[${escapeXml(item.folderName)}]</dim>`
    : "";
  const noteSnippet = item.note ? item.note.trim().slice(0, 50) : "";
  const noteXml = noteSnippet
    ? `<dim>- ${escapeXml(noteSnippet)}</dim>`
    : "";

  // Combine components concisely: Title · domain [Folder] - Note
  const parts = [titleXml];
  if (domainXml) {
    parts.push(`<dim>·</dim>`);
    parts.push(domainXml);
  }
  if (folderXml) {
    parts.push(folderXml);
  }
  if (noteXml) {
    parts.push(noteXml);
  }

  return {
    content: item.url,
    description: parts.join(" "),
  };
}

/**
 * Validates and normalizes target URL before navigation.
 */
export function normalizeUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    // If it has protocol, try parsing directly
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
      new URL(trimmed);
      return trimmed;
    }
    // Prepend https:// if missing
    const withProtocol = `https://${trimmed}`;
    new URL(withProtocol);
    return withProtocol;
  } catch {
    return null;
  }
}

/**
 * Navigates to the selected URL based on the browser disposition.
 */
export async function navigateToUrl(url, disposition = "currentTab") {
  const validUrl = normalizeUrl(url);
  if (!validUrl) {
    console.warn("[Blocksave Omnibox] Invalid or missing URL:", url);
    return;
  }

  try {
    if (disposition === "currentTab") {
      if (chrome.tabs?.update) {
        chrome.tabs.update({ url: validUrl });
      }
    } else if (disposition === "newForegroundTab") {
      if (chrome.tabs?.create) {
        chrome.tabs.create({ url: validUrl, active: true });
      }
    } else if (disposition === "newBackgroundTab") {
      if (chrome.tabs?.create) {
        chrome.tabs.create({ url: validUrl, active: false });
      }
    } else {
      // Default fallback
      if (chrome.tabs?.update) {
        chrome.tabs.update({ url: validUrl });
      }
    }
  } catch (error) {
    console.error("[Blocksave Omnibox] Navigation failed:", error);
  }
}

/**
 * Initializes the Omnibox Controller and attaches all event listeners.
 */
export function initOmnibox() {
  if (typeof chrome === "undefined" || !chrome.omnibox) {
    return;
  }

  // Pre-load data cache on start
  initDataService().catch((err) =>
    console.error("[Blocksave Omnibox] Failed to initialize data service:", err)
  );

  // 1. User focuses address bar and enters keyword
  chrome.omnibox.onInputStarted.addListener(async () => {
    chrome.omnibox.setDefaultSuggestion({
      description:
        "Blocksave: Type to search links, or type <match>//folder</match> (e.g. <match>//design</match>)",
    });
  });

  // 2. User types into address bar
  chrome.omnibox.onInputChanged.addListener(async (text, suggest) => {
    try {
      const [folders, links] = await Promise.all([getFolders(), getLinks()]);

      if (!text || !text.trim()) {
        chrome.omnibox.setDefaultSuggestion({
          description:
            "Blocksave: Type a title, folder, or URL to search saved links",
        });
        const recents = searchLinks("", links, folders, { maxResults: 5 });
        suggest(recents.map((item) => formatSuggestion(item, "")));
        return;
      }

      const parsed = parseCommand(text, folders);
      const results = searchLinks(parsed, links, folders, { maxResults: 5 });

      if (results.length === 0) {
        if (parsed.folder) {
          chrome.omnibox.setDefaultSuggestion({
            description: `Blocksave: No links found in folder <match>${escapeXml(
              parsed.folder
            )}</match>`,
          });
        } else {
          chrome.omnibox.setDefaultSuggestion({
            description: `Blocksave: No matching links found for <match>${escapeXml(
              text
            )}</match>`,
          });
        }
        suggest([]);
        return;
      }

      // Update default suggestion with top hit preview
      const topHit = results[0];
      const matchQuery = parsed.query || text;
      chrome.omnibox.setDefaultSuggestion({
        description: `Open: <match>${escapeXml(
          topHit.title
        )}</match> <dim>·</dim> <url>${escapeXml(topHit.domain)}</url>`,
      });

      // Suggest other matches (up to 5)
      const suggestions = results.map((item) =>
        formatSuggestion(item, matchQuery)
      );
      suggest(suggestions);
    } catch (err) {
      console.error("[Blocksave Omnibox] onInputChanged error:", err);
    }
  });

  // 3. User selects a suggestion or presses Enter
  chrome.omnibox.onInputEntered.addListener(async (text, disposition) => {
    try {
      // If user selected an item from dropdown, text is the link's URL
      if (
        typeof text === "string" &&
        (text.startsWith("http://") ||
          text.startsWith("https://") ||
          text.startsWith("chrome://") ||
          text.startsWith("chrome-extension://"))
      ) {
        navigateToUrl(text, disposition);
        return;
      }

      // If user pressed enter on the default suggestion without selecting from dropdown,
      // text is whatever was typed in the omnibox. Resolve the best matching link.
      const [folders, links] = await Promise.all([getFolders(), getLinks()]);
      const parsed = parseCommand(text, folders);
      const results = searchLinks(parsed, links, folders, { maxResults: 1 });

      if (results.length > 0 && results[0].url) {
        navigateToUrl(results[0].url, disposition);
      } else {
        // If query looks like a domain, attempt navigation
        const domainUrl = normalizeUrl(text);
        if (domainUrl && text.includes(".")) {
          navigateToUrl(domainUrl, disposition);
        } else {
          console.warn(
            "[Blocksave Omnibox] No link found for query:",
            text
          );
        }
      }
    } catch (err) {
      console.error("[Blocksave Omnibox] onInputEntered error:", err);
    }
  });
}

export default {
  initOmnibox,
  escapeXml,
  highlightMatch,
  formatSuggestion,
  normalizeUrl,
  navigateToUrl,
};
