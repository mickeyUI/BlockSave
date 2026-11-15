import { useState, useEffect } from "react";
import {
  FolderIcon,
  PlusIcon,
  LinkIcon,
  TrashIcon,
  LockIcon,
  ArrowLeftIcon,
  SearchIcon,
  NoteIcon,
  GlobeIcon,
  CheckIcon,
} from "./components/Icons";
import FolderCard from "./components/FolderCard";
import LinkCard from "./components/LinkCard";
import CreateFolderModal from "./components/CreateFolderModal";
import AddLinkForm from "./components/AddLinkForm";
import NoteModal from "./components/NoteModal";
import NoteCard from "./components/NoteCard";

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

// Query the active tab in the browser (lastFocusedWindow is essential for Chrome side panels)
/* global chrome */
async function getCurrentTab() {
  if (typeof chrome !== "undefined" && chrome?.tabs?.query) {
    try {
      const tabs = await chrome.tabs.query({
        active: true,
        lastFocusedWindow: true,
      });
      if (tabs && tabs.length > 0 && tabs[0]?.url) {
        return tabs[0];
      }
      const currentWinTabs = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (currentWinTabs && currentWinTabs.length > 0 && currentWinTabs[0]?.url) {
        return currentWinTabs[0];
      }
    } catch (err) {
      console.warn("Could not query active tab:", err);
    }
  }
  if (typeof window !== "undefined" && window.location?.href) {
    return {
      url: window.location.href,
      title: document.title || "Current Page",
      favIconUrl: "",
    };
  }
  return null;
}

export default function App() {
  // Active navigation tab ("links" or "notes")
  const [activeTab, setActiveTab] = useState("links");

  // Folders and links state with chrome.storage.local persistence
  const [folders, setFolders] = useState(INITIAL_FOLDERS);
  const [links, setLinks] = useState(INITIAL_LINKS);
  const [notes, setNotes] = useState([]);
  const [isStorageReady, setIsStorageReady] = useState(false);

  // Active folder ID (null means in folders overview)
  const [activeFolderId, setActiveFolderId] = useState(null);

  // Search query
  const [searchQuery, setSearchQuery] = useState("");

  // New Folder Modal / Form state
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [selectedColor, setSelectedColor] = useState(FOLDER_COLORS[0].hex);

  // Note Modal / Form state
  const [isCreatingNote, setIsCreatingNote] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newNoteContent, setNewNoteContent] = useState("");
  const [selectedNoteColor, setSelectedNoteColor] = useState(FOLDER_COLORS[0].hex);

  // New Link Form inside folder
  const [urlInput, setUrlInput] = useState("");
  const [titleInput, setTitleInput] = useState("");
  const [isAddingLink, setIsAddingLink] = useState(false);

  // Copied feedback tracker
  const [copiedId, setCopiedId] = useState(null);

  // Added current link feedback tracker
  const [justAddedCurrent, setJustAddedCurrent] = useState(false);

  // 1. Initial Load from chrome.storage.local
  useEffect(() => {
    storage
      .get(["blocksave_folders", "blocksave_links", "blocksave_notes"])
      .then((data) => {
        if (data.blocksave_folders && Array.isArray(data.blocksave_folders)) {
          setFolders(data.blocksave_folders);
        }
        if (data.blocksave_links && Array.isArray(data.blocksave_links)) {
          setLinks(data.blocksave_links);
        }
        if (data.blocksave_notes && Array.isArray(data.blocksave_notes)) {
          setNotes(data.blocksave_notes);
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

  // 4. Persist to chrome.storage.local whenever notes change (after initial load)
  useEffect(() => {
    if (!isStorageReady) return;
    storage.set({ blocksave_notes: notes });
  }, [notes, isStorageReady]);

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

  // Add currently open browser tab directly to the active folder
  const handleAddCurrentLink = async () => {
    if (!activeFolderId) {
      alert("You must select a folder before adding links!");
      return;
    }

    const tab = await getCurrentTab();
    if (!tab || !tab.url) {
      alert("Could not detect the current active browser tab.");
      return;
    }

    let trimmedUrl = tab.url.trim();
    if (!trimmedUrl) return;

    // Automatically add https:// if missing
    if (
      !/^https?:\/\//i.test(trimmedUrl) &&
      !/^[a-zA-Z0-9+.-]+:\/\//i.test(trimmedUrl)
    ) {
      trimmedUrl = "https://" + trimmedUrl;
    }

    let hostname = "";
    try {
      const parsed = new URL(trimmedUrl);
      hostname = parsed.hostname.replace(/^www\./, "");
    } catch {
      hostname = trimmedUrl;
    }

    const tabTitle = (tab.title || "").trim();
    const isTitleBlank = !tabTitle;
    const initialTitle = isTitleBlank ? hostname : tabTitle;
    const initialLogoUrl =
      tab.favIconUrl ||
      (hostname
        ? `https://www.google.com/s2/favicons?domain=${hostname}&sz=64`
        : "");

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
    setJustAddedCurrent(true);
    setTimeout(() => setJustAddedCurrent(false), 1800);

    // If title was blank or default, fetch title & logo from website metadata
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
  };

  // Helper to prefill active tab inside the manual Add Link form
  const handleFillCurrentTabInForm = async () => {
    const tab = await getCurrentTab();
    if (tab?.url) {
      setUrlInput(tab.url);
      if (tab.title && !titleInput) {
        setTitleInput(tab.title);
      }
    }
  };

  // Delete link handler
  const handleDeleteLink = (linkId, e) => {
    e?.stopPropagation();
    setLinks((prev) => prev.filter((l) => l.id !== linkId));
  };

  // Note creation handler
  const handleCreateNote = (e) => {
    e?.preventDefault();
    const trimmedTitle = newNoteTitle.trim();
    const trimmedContent = newNoteContent.trim();
    if (!trimmedTitle && !trimmedContent) return;

    const newNote = {
      id: "n-" + Date.now(),
      title: trimmedTitle,
      content: trimmedContent,
      color: selectedNoteColor,
      createdAt: Date.now(),
    };

    setNotes((prev) => [newNote, ...prev]);
    setNewNoteTitle("");
    setNewNoteContent("");
    setIsCreatingNote(false);
  };

  // Start editing note
  const handleStartEditNote = (note) => {
    setIsCreatingNote(false);
    setEditingNote(note);
    setNewNoteTitle(note.title || "");
    setNewNoteContent(note.content || "");
    setSelectedNoteColor(note.color || FOLDER_COLORS[0].hex);
  };

  // Save edited note
  const handleSaveEditNote = (e) => {
    e?.preventDefault();
    if (!editingNote) return;
    const trimmedTitle = newNoteTitle.trim();
    const trimmedContent = newNoteContent.trim();
    if (!trimmedTitle && !trimmedContent) return;

    setNotes((prev) =>
      prev.map((n) =>
        n.id === editingNote.id
          ? {
              ...n,
              title: trimmedTitle,
              content: trimmedContent,
              color: selectedNoteColor,
              updatedAt: Date.now(),
            }
          : n
      )
    );
    setEditingNote(null);
    setNewNoteTitle("");
    setNewNoteContent("");
  };

  // Delete note handler
  const handleDeleteNote = (noteId, e) => {
    e?.stopPropagation();
    if (confirm("Delete this note?")) {
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      if (editingNote?.id === noteId) {
        setEditingNote(null);
        setNewNoteTitle("");
        setNewNoteContent("");
      }
    }
  };

  // Copy handler
  const handleCopy = (text, id, e) => {
    e?.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((curr) => (curr === id ? null : curr));
    }, 1800);
  };

  // Filter notes by title or content
  const filteredNotes = notes.filter((note) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      note.title?.toLowerCase().includes(q) ||
      note.content?.toLowerCase().includes(q)
    );
  });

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
            {activeTab === "links" ? (
              <>
                <span>{folders.length} folders</span>
                <span className="text-neutral-700">•</span>
                <span>{links.length} links</span>
              </>
            ) : (
              <span>
                {notes.length} {notes.length === 1 ? "note" : "notes"}
              </span>
            )}
          </div>
        </header>

        {/* Navigation Tab Bar: Links vs Notes */}
        <div className="px-5 pt-3 pb-2.5 bg-[#09090b] border-b border-neutral-900 shrink-0">
          <div className="flex items-center p-1 bg-black/60 border border-neutral-800/80 rounded-2xl w-full">
            <button
              onClick={() => {
                setActiveTab("links");
                setSearchQuery("");
                setIsCreatingNote(false);
                setEditingNote(null);
              }}
              className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-medium transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === "links"
                  ? "bg-neutral-800 text-white shadow-sm"
                  : "text-neutral-400 hover:text-neutral-200"
              }`}
            >
              <FolderIcon className="w-3.5 h-3.5" />
              <span>Links</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
                  activeTab === "links"
                    ? "bg-neutral-700 text-neutral-200"
                    : "bg-neutral-900 text-neutral-500"
                }`}
              >
                {links.length}
              </span>
            </button>
            <button
              onClick={() => {
                setActiveTab("notes");
                setSearchQuery("");
                setIsCreatingFolder(false);
                setIsAddingLink(false);
              }}
              className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-medium transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === "notes"
                  ? "bg-neutral-800 text-white shadow-sm"
                  : "text-neutral-400 hover:text-neutral-200"
              }`}
            >
              <NoteIcon className="w-3.5 h-3.5" />
              <span>Notes</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
                  activeTab === "notes"
                    ? "bg-neutral-700 text-neutral-200"
                    : "bg-neutral-900 text-neutral-500"
                }`}
              >
                {notes.length}
              </span>
            </button>
          </div>
        </div>

        {/* Search bar & Breadcrumbs bar */}
        <div className="px-5 py-3 border-b border-neutral-900/80 bg-[#0c0c0e] flex flex-col gap-2.5 shrink-0">
          {activeTab === "links" ? (
            activeFolder ? (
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
            )
          ) : (
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-neutral-500">
                All Notes Overview
              </span>
              <button
                onClick={() => {
                  setEditingNote(null);
                  setNewNoteTitle("");
                  setNewNoteContent("");
                  setSelectedNoteColor(FOLDER_COLORS[0].hex);
                  setIsCreatingNote(true);
                }}
                className="flex items-center gap-1.5 text-xs bg-white text-black font-medium px-3 py-1.5 rounded-xl hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                <PlusIcon className="w-3.5 h-3.5" />
                <span>New Note</span>
              </button>
            </div>
          )}

          {/* Quick Search Input */}
          <div className="relative">
            <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-500" />
            <input
              type="text"
              placeholder={
                activeTab === "notes"
                  ? "Search notes by title or content..."
                  : activeFolder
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
          {/* TAB 1: LINKS VIEW (FOLDERS & STORED LINKS)               */}
          {/* ======================================================== */}
          {activeTab === "links" && (
            <>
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
                className="p-4 rounded-2xl border flex flex-col gap-3"
                style={{
                  backgroundColor: "#111113",
                  borderColor: "#26262a",
                }}
              >
                {/* Folder Info on Top */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <div
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: activeFolder.color }}
                    />
                    <h2 className="text-sm font-semibold text-white truncate">
                      {activeFolder.name}
                    </h2>
                  </div>
                  <span className="text-[11px] font-mono text-neutral-400 shrink-0">
                    {currentFolderLinks.length} {currentFolderLinks.length === 1 ? "link" : "links"} saved
                  </span>
                </div>

                {/* Buttons Underneath */}
                <div className="flex items-center gap-2 pt-1 border-t border-neutral-800/60">
                  <button
                    type="button"
                    onClick={handleAddCurrentLink}
                    disabled={justAddedCurrent}
                    className="flex-1 flex items-center justify-center gap-1.5 text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-medium py-2 px-3 rounded-xl border border-neutral-700/80 transition-all cursor-pointer"
                    title="Add currently open browser tab to this folder"
                  >
                    {justAddedCurrent ? (
                      <>
                        <CheckIcon className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Added!</span>
                      </>
                    ) : (
                      <>
                        <GlobeIcon className="w-3.5 h-3.5 text-neutral-400" />
                        <span>Add Current Link</span>
                      </>
                    )}
                  </button>

                  {!isAddingLink && (
                    <button
                      type="button"
                      onClick={() => setIsAddingLink(true)}
                      className="flex-1 flex items-center justify-center gap-1.5 text-xs bg-white text-black font-medium py-2 px-3 rounded-xl hover:bg-neutral-200 transition-colors cursor-pointer"
                    >
                      <PlusIcon className="w-3.5 h-3.5" />
                      <span>Add Link</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Modular Add Link Form */}
              {isAddingLink && (
                <AddLinkForm
                  folderName={activeFolder.name}
                  urlInput={urlInput}
                  onChangeUrl={setUrlInput}
                  titleInput={titleInput}
                  onChangeTitle={setTitleInput}
                  onFillCurrentTab={handleFillCurrentTabInForm}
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
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={handleAddCurrentLink}
                          disabled={justAddedCurrent}
                          className="text-xs bg-neutral-800 hover:bg-neutral-700 text-white px-3.5 py-2 rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1.5 border border-neutral-700/80"
                        >
                          {justAddedCurrent ? (
                            <>
                              <CheckIcon className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400">Added!</span>
                            </>
                          ) : (
                            <>
                              <GlobeIcon className="w-3.5 h-3.5 text-neutral-400" />
                              <span>Add current link</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsAddingLink(true)}
                          className="text-xs bg-white text-black font-medium px-3.5 py-2 rounded-xl hover:bg-neutral-200 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <PlusIcon className="w-3.5 h-3.5" />
                          <span>Add link</span>
                        </button>
                      </div>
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
        </>
      )}

      {/* ======================================================== */}
      {/* TAB 2: NOTES VIEW (STICKY NOTES)                         */}
      {/* ======================================================== */}
      {activeTab === "notes" && (
        <div className="space-y-4">
          {/* Create Note Modal */}
          {isCreatingNote && (
            <NoteModal
              isEditing={false}
              title={newNoteTitle}
              onChangeTitle={setNewNoteTitle}
              content={newNoteContent}
              onChangeContent={setNewNoteContent}
              colors={FOLDER_COLORS}
              selectedColor={selectedNoteColor}
              onSelectColor={setSelectedNoteColor}
              onSubmit={handleCreateNote}
              onClose={() => {
                setIsCreatingNote(false);
                setNewNoteTitle("");
                setNewNoteContent("");
              }}
            />
          )}

          {/* Edit Note Modal */}
          {editingNote && (
            <NoteModal
              isEditing={true}
              title={newNoteTitle}
              onChangeTitle={setNewNoteTitle}
              content={newNoteContent}
              onChangeContent={setNewNoteContent}
              colors={FOLDER_COLORS}
              selectedColor={selectedNoteColor}
              onSelectColor={setSelectedNoteColor}
              onSubmit={handleSaveEditNote}
              onClose={() => {
                setEditingNote(null);
                setNewNoteTitle("");
                setNewNoteContent("");
              }}
            />
          )}

          {/* Notes Count & Info Header */}
          <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500 uppercase px-1">
            <span>Your Sticky Notes ({filteredNotes.length})</span>
            <span>Click note to edit</span>
          </div>

          {/* Notes List / Empty State */}
          {filteredNotes.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-neutral-800 rounded-2xl">
              <NoteIcon className="w-8 h-8 text-neutral-600 mx-auto mb-2" />
              <p className="text-xs text-neutral-400 mb-1">
                {searchQuery
                  ? "No notes match your search filter."
                  : "No notes yet."}
              </p>
              <p className="text-[11px] text-neutral-600 mb-3">
                Add quick thoughts, reminders, or code snippets.
              </p>
              {!isCreatingNote && !editingNote && (
                <button
                  onClick={() => {
                    setEditingNote(null);
                    setNewNoteTitle("");
                    setNewNoteContent("");
                    setSelectedNoteColor(FOLDER_COLORS[0].hex);
                    setIsCreatingNote(true);
                  }}
                  className="text-xs bg-neutral-800 hover:bg-neutral-700 text-white px-3.5 py-2 rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  <PlusIcon className="w-3.5 h-3.5" />
                  Create your first note
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredNotes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  isCopied={copiedId === note.id}
                  onCopy={handleCopy}
                  onEdit={handleStartEditNote}
                  onDelete={handleDeleteNote}
                />
              ))}
            </div>
          )}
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
        {activeTab === "links" && activeFolder && (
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
