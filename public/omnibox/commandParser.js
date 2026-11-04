/**
 * Command Parser for Omnibox Link Search
 * Converts user input strings into a structured search request.
 *
 * Supported query types:
 * - "design figma"        -> folder: "Design", query: "figma", type: "folder_search"
 * - "//design"            -> folder: "Design", query: "", type: "folder_search"
 * - "//design figma"      -> folder: "Design", query: "figma", type: "folder_search"
 * - "folder:design react" -> folder: "design", query: "react", type: "explicit_folder_search"
 * - "in:design react"     -> folder: "design", query: "react", type: "explicit_folder_search"
 * - "github.com"          -> folder: null, query: "github.com", type: "domain_search"
 * - "react"               -> folder: null, query: "react", type: "general_search"
 * - ""                    -> empty query
 */

export function parseCommand(rawText, availableFolders = []) {
  if (!rawText || !rawText.trim()) {
    return {
      raw: "",
      type: "empty",
      folder: null,
      query: "",
    };
  }

  // 1. Normalize: trim and strip leading slashes (e.g. "//design figma" -> "design figma")
  const trimmed = rawText.trim();
  const cleaned = trimmed.replace(/^\/+/, "").trim();

  if (!cleaned) {
    return {
      raw: rawText,
      type: "empty",
      folder: null,
      query: "",
    };
  }

  // 2. Explicit folder filter with quotes: folder:"Design Inspiration" figma
  const quotedMatch = cleaned.match(/^(?:folder|in):"([^"]+)"(?:\s+(.*))?$/i);
  if (quotedMatch) {
    return {
      raw: rawText,
      type: "explicit_folder_search",
      folder: quotedMatch[1].trim(),
      query: (quotedMatch[2] || "").trim(),
    };
  }

  // 3. Explicit folder filter without quotes: folder:design react
  const unquotedMatch = cleaned.match(/^(?:folder|in):([^\s]+)(?:\s+(.*))?$/i);
  if (unquotedMatch) {
    return {
      raw: rawText,
      type: "explicit_folder_search",
      folder: unquotedMatch[1].trim(),
      query: (unquotedMatch[2] || "").trim(),
    };
  }

  // 4. Folder recognition against available folders
  if (availableFolders && availableFolders.length > 0) {
    const cleanedLower = cleaned.toLowerCase();

    // Sort folders by name length descending so multi-word folders match before single words
    const sortedFolders = [...availableFolders].sort(
      (a, b) => (b.name || "").length - (a.name || "").length
    );

    // A. Exact match with a folder name (e.g. user typed "design inspiration" or "design")
    for (const folder of sortedFolders) {
      if (!folder.name) continue;
      const fNameLower = folder.name.toLowerCase();

      if (cleanedLower === fNameLower) {
        return {
          raw: rawText,
          type: "folder_search",
          folder: folder.name,
          query: "",
        };
      }

      // Starts with folder name followed by space (e.g. "design inspiration figma")
      if (cleanedLower.startsWith(fNameLower + " ")) {
        const subQuery = cleaned.slice(fNameLower.length).trim();
        return {
          raw: rawText,
          type: "folder_search",
          folder: folder.name,
          query: subQuery,
        };
      }
    }

    // B. First word match against folder words (e.g. folder is "Design Inspiration", user types "design figma")
    const firstSpaceIndex = cleaned.indexOf(" ");
    if (firstSpaceIndex !== -1) {
      const firstWord = cleaned.slice(0, firstSpaceIndex).toLowerCase();
      const matchedFolder = sortedFolders.find((f) => {
        if (!f.name) return false;
        const words = f.name.toLowerCase().split(/\s+/);
        return (
          words.some((w) => w === firstWord) ||
          f.name.toLowerCase().startsWith(firstWord)
        );
      });

      if (matchedFolder) {
        return {
          raw: rawText,
          type: "folder_search",
          folder: matchedFolder.name,
          query: cleaned.slice(firstSpaceIndex + 1).trim(),
        };
      }
    } else {
      // Single word: check if it partially matches any folder name
      const matchedFolder = sortedFolders.find((f) => {
        if (!f.name) return false;
        const fLower = f.name.toLowerCase();
        const words = fLower.split(/\s+/);
        return words.some((w) => w === cleanedLower) || fLower.startsWith(cleanedLower);
      });

      if (matchedFolder) {
        return {
          raw: rawText,
          type: "folder_search",
          folder: matchedFolder.name,
          query: "",
        };
      }
    }
  }

  // 5. Check if query looks like a domain / URL (e.g. "github.com" or "site.org/docs")
  if (/\.[a-z]{2,}(?:\/.*)?$/i.test(cleaned) || /^https?:\/\//i.test(cleaned)) {
    return {
      raw: rawText,
      type: "domain_search",
      folder: null,
      query: cleaned,
    };
  }

  // 6. Default general search
  return {
    raw: rawText,
    type: "general_search",
    folder: null,
    query: cleaned,
  };
}

export default parseCommand;
