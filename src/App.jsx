import { useState, useEffect } from "react";
import {
  FolderIcon,
  PlusIcon,
  LinkIcon,
  TrashIcon,
  LockIcon,
  ArrowLeftIcon,
  SearchIcon,
} from "./components/Icons";
import FolderCard from "./components/FolderCard";
import LinkCard from "./components/LinkCard";
import CreateFolderModal from "./components/CreateFolderModal";
import AddLinkForm from "./components/AddLinkForm";

// The 8 selectable folder colors
const FOLDER_COLORS = [
  { id: "crimson", name: "Crimson", hex: "#ef4444" },
  { id: "amber", name: "Amber", hex: "#f97316" },
  { id: "gold", name: "Gold", hex: "#eab308" },
  { id: "emerald", name: "Emerald", hex: "#10b981" },
  { id: "cyan", name: "Cyan", hex: "#06b6d4" },
  { id: "blue", name: "Blue", hex: "#3b82f6" },
  { id: "violet", name: "Violet", hex: "#8b5cf6" },
  { id: "rose", name: "Rose", hex: "#f43f5e" },
];

const INITIAL_FOLDERS = [
  {
    id: "f-1",
    name: "Design Inspiration",
    color: "#10b981", // Emerald
    createdAt: Date.now() - 86400000 * 3,
  },
  {
    id: "f-2",
    name: "Developer Tools",
    color: "#3b82f6", // Blue
    createdAt: Date.now() - 86400000 * 2,
  },
  {
    id: "f-3",
    name: "Reading Vault",
    color: "#8b5cf6", // Violet
    createdAt: Date.now() - 86400000,
  },
];

const INITIAL_LINKS = [
  {
    id: "l-1",
    folderId: "f-1",
    title: "Minimal Gallery",
    url: "https://minimal.gallery",
    logoUrl: "https://www.google.com/s2/favicons?domain=minimal.gallery&sz=64",
    createdAt: Date.now() - 86400000 * 2,
  },
  {
    id: "l-2",
    folderId: "f-1",
    title: "Siteinspire",
    url: "https://www.siteinspire.com",
    logoUrl: "https://www.google.com/s2/favicons?domain=siteinspire.com&sz=64",
    createdAt: Date.now() - 86400000,
  },
  {
    id: "l-3",
    folderId: "f-2",
    title: "GitHub Trending",
    url: "https://github.com/trending",
    logoUrl: "https://www.google.com/s2/favicons?domain=github.com&sz=64",
    createdAt: Date.now() - 86400000 * 2,
  },
  {
    id: "l-4",
    folderId: "f-2",
    title: "Tailwind CSS Docs",
    url: "https://tailwindcss.com/docs",
    logoUrl: "https://www.google.com/s2/favicons?domain=tailwindcss.com&sz=64",
    createdAt: Date.now() - 86400000,
  },
  {
    id: "l-5",
    folderId: "f-3",
    title: "Hacker News",
    url: "https://news.ycombinator.com",
    logoUrl: "https://www.google.com/s2/favicons?domain=news.ycombinator.com&sz=64",
    createdAt: Date.now() - 3600000 * 5,
  },
];

import storage from "../services/storage";

// Asynchronously fetch website metadata (title & high-res logo) after save
async function fetchWebsiteMetadata(url) {
  try {
    const res = await fetch(
      `https://api.microlink.io?url=${encodeURIComponent(url)}`
    );
    if (!res.ok) return null;
    const json = await res.json();
    if (json.status === "success" && json.data) {
      return {
        title: json.data.title || null,
        logo: json.data.logo?.url || null,
      };
    }
  } catch {
    // Graceful fallback on network/CORS error
  }
  return null;
}

export default function App() {
  // Folders and links state with chrome.storage.local persistence
  const [folders, setFolders] = useState(INITIAL_FOLDERS);
  const [links, setLinks] = useState(INITIAL_LINKS);
  const [isStorageReady, setIsStorageReady] = useState(false);

  // Active folder ID (null means in folders overview)
  const [activeFolderId, setActiveFolderId] = useState(null);

  // Search query
  const [searchQuery, setSearchQuery] = useState("");

  // New Folder Modal / Form state
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [selectedColor, setSelectedColor] = useState(FOLDER_COLORS[0].hex);

  // New Link Form inside folder
  const [urlInput, setUrlInput] = useState("");
  const [titleInput, setTitleInput] = useState("");
  const [isAddingLink, setIsAddingLink] = useState(false);

  // Copied feedback tracker
  const [copiedId, setCopiedId] = useState(null);

  // 1. Initial Load from chrome.storage.local
  useEffect(() => {
    storage
      .get(["blocksave_folders", "blocksave_links"])
      .then((data) => {
        if (data.blocksave_folders && Array.isArray(data.blocksave_folders)) {
          setFolders(data.blocksave_folders);
        }
        if (data.blocksave_links && Array.isArray(data.blocksave_links)) {
          setLinks(data.blocksave_links);
        }
        setIsStorageReady(true);
      })
      .catch(() => {
        setIsStorageReady(true);
      });
  }, []);

  // 2. Persist to chrome.storage.local whenever folders change (after initial load)
  useEffect(() => {
    if (!isStorageReady) return;
    storage.set({ blocksave_folders: folders });
  }, [folders, isStorageReady]);

  // 3. Persist to chrome.storage.local whenever links change (after initial load)
  useEffect(() => {
    if (!isStorageReady) return;
    storage.set({ blocksave_links: links });
  }, [links, isStorageReady]);

  // Current active folder object
  const activeFolder = folders.find((f) => f.id === activeFolderId) || null;

  // Folder creation handler
  const handleCreateFolder = (e) => {
    e?.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;

    const newFolder = {
      id: "f-" + Date.now(),
      name: trimmed,
      color: selectedColor,
      createdAt: Date.now(),
    };

    setFolders((prev) => [...prev, newFolder]);
    setNewFolderName("");
    setIsCreatingFolder(false);
    setActiveFolderId(newFolder.id);
  };

  // Folder deletion handler
  const handleDeleteFolder = (folderId, e) => {
    e?.stopPropagation();
    if (confirm("Delete this folder and all stored links?")) {
      setFolders((prev) => prev.filter((f) => f.id !== folderId));
      setLinks((prev) => prev.filter((link) => link.folderId !== folderId));
      if (activeFolderId === folderId) {
        setActiveFolderId(null);
      }
    }
  };

  // Link creation handler
  const handleAddLink = (e) => {
    e?.preventDefault();
    if (!activeFolderId) {
      alert("You must select a folder before adding links!");
      return;
    }

    let trimmedUrl = urlInput.trim();
    if (!trimmedUrl) return;

    // Automatically add https:// if missing
    if (!/^https?:\/\//i.test(trimmedUrl)) {
      trimmedUrl = "https://" + trimmedUrl;
    }

    // Extract hostname for initial fallback title and logo
    let hostname = "";
    try {
      const parsed = new URL(trimmedUrl);
      hostname = parsed.hostname.replace(/^www\./, "");
    } catch {
      hostname = trimmedUrl;
    }

    const isTitleBlank = !titleInput.trim();
    const initialTitle = isTitleBlank ? hostname : titleInput.trim();
    const initialLogoUrl = hostname
      ? `https://www.google.com/s2/favicons?domain=${hostname}&sz=64`
      : "";

    const newLinkId = "l-" + Date.now();
    const newLink = {
      id: newLinkId,
      folderId: activeFolderId,
      title: initialTitle,
      url: trimmedUrl,
      logoUrl: initialLogoUrl,
      isFetchingTitle: isTitleBlank,
      createdAt: Date.now(),
    };

    setLinks((prev) => [newLink, ...prev]);

    // If title was blank, fetch title & logo from website metadata after save!
    if (isTitleBlank) {
      fetchWebsiteMetadata(trimmedUrl).then((meta) => {
        if (meta) {
          setLinks((prev) =>
            prev.map((l) =>
              l.id === newLinkId
                ? {
                    ...l,
                    title: meta.title || l.title,
                    logoUrl: meta.logo || l.logoUrl,
                    isFetchingTitle: false,
                  }
                : l
            )
          );
        } else {
          setLinks((prev) =>
            prev.map((l) =>
              l.id === newLinkId ? { ...l, isFetchingTitle: false } : l
            )
          );
        }
      });
    }

    // Reset inputs
    setUrlInput("");
    setTitleInput("");
    setIsAddingLink(false);
  };

  // Delete link handler
  const handleDeleteLink = (linkId, e) => {
    e?.stopPropagation();
    setLinks((prev) => prev.filter((l) => l.id !== linkId));
  };

  // Copy link URL handler
  const handleCopy = (text, id, e) => {
    e?.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((curr) => (curr === id ? null : curr));
    }, 1800);
  };

  // Filter links in active folder
  const currentFolderLinks = links.filter(
    (link) => link.folderId === activeFolderId
  );

  const filteredLinks = currentFolderLinks.filter((link) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      link.title?.toLowerCase().includes(q) ||
      link.url?.toLowerCase().includes(q)
    );
  });

  // Filter folders when in overview
  const filteredFolders = folders.filter((folder) => {
    if (!searchQuery) return true;
    return folder.name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="min-h-screen bg-black text-white font-sans antialiased selection:bg-neutral-800 selection:text-white flex flex-col items-center p-0 sm:py-6 sm:px-4">
      {/* Main Extension Container */}
      <div className="w-full max-w-lg bg-[#0a0a0a] border-0 sm:border sm:border-neutral-800 sm:rounded-3xl shadow-2xl flex flex-col min-h-screen sm:min-h-[640px] overflow-hidden">
        {/* Top Minimalist Header */}
        <header className="px-5 py-4 border-b border-neutral-900 bg-[#09090b] flex items-center justify-between sticky top-0 z-20 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-white flex items-center justify-center text-black font-black text-xs tracking-tighter">
              BS
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-semibold tracking-wide text-neutral-100 uppercase">
                  Blocksave
                </h1>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-neutral-900 border border-neutral-800 text-neutral-400">
                  Extension
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-neutral-400">
            <span>{folders.length} folders</span>
            <span className="text-neutral-700">•</span>
            <span>{links.length} links</span>
          </div>
        </header>

        {/* Search bar & Breadcrumbs bar */}
        <div className="px-5 py-3 border-b border-neutral-900/80 bg-[#0c0c0e] flex flex-col gap-2.5 shrink-0">
          {activeFolder ? (
            <div className="flex items-center justify-between">
              <button
                onClick={() => {
                  setActiveFolderId(null);
                  setSearchQuery("");
                  setIsAddingLink(false);
                }}
                className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-white transition-colors cursor-pointer group"
              >
                <ArrowLeftIcon className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
                <span className="font-mono">Folders</span>
                <span className="text-neutral-600">/</span>
                <span className="font-medium text-white flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-neutral-800 bg-neutral-900">
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: activeFolder.color }}
                  />
                  {activeFolder.name}
                </span>
              </button>

              <button
                onClick={(e) => handleDeleteFolder(activeFolder.id, e)}
                className="p-2 rounded-xl text-neutral-400 hover:text-red-400 hover:bg-neutral-900 transition-colors cursor-pointer"
                title="Delete this folder"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-neutral-500">
                All Folders Overview
              </span>
              <button
                onClick={() => setIsCreatingFolder(true)}
                className="flex items-center gap-1.5 text-xs bg-white text-black font-medium px-3 py-1.5 rounded-xl hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                <PlusIcon className="w-3.5 h-3.5" />
                <span>New Folder</span>
              </button>
            </div>
          )}

          {/* Quick Search Input */}
          <div className="relative">
            <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-500" />
            <input
              type="text"
              placeholder={
                activeFolder
                  ? `Search links in "${activeFolder.name}"...`
                  : "Search folders..."
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#141416] border border-neutral-800 rounded-xl pl-9 pr-3 py-2 text-xs text-neutral-200 placeholder-neutral-500 focus:outline-none focus:border-neutral-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white text-xs cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Content Area */}
        <main className="flex-1 p-5 overflow-y-auto">
          {/* ======================================================== */}
          {/* VIEW 1: FOLDERS LIST (WHEN NO FOLDER IS SELECTED)        */}
          {/* ======================================================== */}
          {!activeFolder && (
            <div className="space-y-5">
              {/* Modular Folder Creation Modal */}
              {isCreatingFolder && (
                <CreateFolderModal
                  folderName={newFolderName}
                  onChangeFolderName={setNewFolderName}
                  colors={FOLDER_COLORS}
                  selectedColor={selectedColor}
                  onSelectColor={setSelectedColor}
                  onSubmit={handleCreateFolder}
                  onClose={() => setIsCreatingFolder(false)}
                />
              )}

              {/* Notice: Links require folder (only shown if no folders are created) */}
              {folders.length === 0 && (
                <div className="flex items-start gap-3 p-4 rounded-2xl border border-neutral-800/80 bg-neutral-900/40 text-neutral-400">
                  <div className="p-2 rounded-xl bg-neutral-800/80 text-neutral-300 mt-0.5">
                    <LockIcon className="w-4 h-4" />
                  </div>
                  <div className="text-xs space-y-0.5">
                    <div className="font-medium text-neutral-200">
                      Folder Required for Storing Links
                    </div>
                    <p className="text-[11px] text-neutral-400 leading-relaxed">
                      You cannot add links without selecting a folder. Click on any
                      folder rectangle below or create a new one to store your links.
                    </p>
                  </div>
                </div>
              )}

              {/* Folder Rectangles Grid */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500 uppercase px-1">
                  <span>Your Folders ({filteredFolders.length})</span>
                  <span>Click to open</span>
                </div>

                {filteredFolders.length === 0 ? (
                  <div className="text-center py-12 border border-dashed border-neutral-800 rounded-2xl">
                    <FolderIcon className="w-8 h-8 text-neutral-600 mx-auto mb-2" />
                    <p className="text-xs text-neutral-400 mb-3">
                      {searchQuery
                        ? "No folders match your search."
                        : "No folders yet."}
                    </p>
                    <button
                      onClick={() => setIsCreatingFolder(true)}
                      className="text-xs bg-neutral-800 hover:bg-neutral-700 text-white px-3.5 py-2 rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <PlusIcon className="w-3.5 h-3.5" />
                      Create your first folder
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5">
                    {filteredFolders.map((folder) => {
                      const count = links.filter(
                        (l) => l.folderId === folder.id
                      ).length;
                      return (
                        <FolderCard
                          key={folder.id}
                          folder={folder}
                          linkCount={count}
                          onSelect={() => {
                            setActiveFolderId(folder.id);
                            setSearchQuery("");
                          }}
                          onDelete={handleDeleteFolder}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 2: ACTIVE FOLDER VIEW (LINKS ONLY)                  */}
          {/* ======================================================== */}
          {activeFolder && (
            <div className="space-y-4">
              {/* Folder Summary Ribbon */}
              <div
                className="p-4 rounded-2xl border flex items-center justify-between"
                style={{
                  backgroundColor: "#111113",
                  borderColor: "#26262a",
                }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-3.5 h-3.5 rounded-full"
                    style={{ backgroundColor: activeFolder.color }}
                  />
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      {activeFolder.name}
                    </h2>
                    <p className="text-[11px] font-mono text-neutral-400">
                      {currentFolderLinks.length} links saved
                    </p>
                  </div>
                </div>

                {!isAddingLink && (
                  <button
                    onClick={() => setIsAddingLink(true)}
                    className="flex items-center gap-1.5 text-xs bg-white text-black font-medium px-3.5 py-1.5 rounded-xl hover:bg-neutral-200 transition-colors cursor-pointer"
                  >
                    <PlusIcon className="w-3.5 h-3.5" />
                    <span>Add Link</span>
                  </button>
                )}
              </div>

              {/* Modular Add Link Form */}
              {isAddingLink && (
                <AddLinkForm
                  folderName={activeFolder.name}
                  urlInput={urlInput}
                  onChangeUrl={setUrlInput}
                  titleInput={titleInput}
                  onChangeTitle={setTitleInput}
                  onSubmit={handleAddLink}
                  onClose={() => setIsAddingLink(false)}
                />
              )}

              {/* Links List */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500 uppercase px-1">
                  <span>Saved Links ({filteredLinks.length})</span>
                  <span>{activeFolder.name}</span>
                </div>

                {filteredLinks.length === 0 ? (
                  <div className="text-center py-12 border border-dashed border-neutral-800 rounded-2xl">
                    <LinkIcon className="w-7 h-7 text-neutral-600 mx-auto mb-2" />
                    <p className="text-xs text-neutral-400 mb-1">
                      {searchQuery
                        ? "No links match your search filter."
                        : `No links in "${activeFolder.name}" yet.`}
                    </p>
                    <p className="text-[11px] text-neutral-600 mb-3">
                      Add links to keep this folder organized.
                    </p>
                    {!isAddingLink && (
                      <button
                        onClick={() => setIsAddingLink(true)}
                        className="text-xs bg-neutral-800 hover:bg-neutral-700 text-white px-3.5 py-2 rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <PlusIcon className="w-3.5 h-3.5" />
                        Add first link
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredLinks.map((link) => (
                      <LinkCard
                        key={link.id}
                        link={link}
                        isCopied={copiedId === link.id}
                        onCopy={handleCopy}
                        onDelete={handleDeleteLink}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>

        {/* Minimal Footer */}
        <footer className="px-5 py-3.5 border-t border-neutral-900 bg-[#09090b] flex items-center justify-between text-[11px] font-mono text-neutral-500 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
            <span>chrome.storage.local</span>
          </div>

          <div className="flex items-center gap-3">
            {activeFolder && (
              <button
                onClick={() => {
                  setActiveFolderId(null);
                  setSearchQuery("");
                }}
                className="hover:text-white transition-colors cursor-pointer"
              >
                ← All Folders
              </button>
            )}
            <span className="text-neutral-700">|</span>
            <span>Minimalist UI</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
