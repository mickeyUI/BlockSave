// Background service worker for Blocksave extension
/* global chrome */

import { initOmnibox } from "./omnibox/omniboxController.js";

// Allows users to open the side panel by clicking the extension icon in the toolbar
if (chrome?.sidePanel?.setPanelBehavior) {
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error) => console.error(error));
}

// Initialize Omnibox address bar link search
initOmnibox();
