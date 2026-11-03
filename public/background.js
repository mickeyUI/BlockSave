// Allows users to open the side panel by clicking the extension icon in the toolbar
/* global chrome */
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error(error));
