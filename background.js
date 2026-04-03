// CBWMap Background Service Worker

chrome.action.onClicked.addListener(() => {
  chrome.runtime.openOptionsPage();
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "openOptions") {
    chrome.runtime.openOptionsPage();
  }
});

// For future expandability (e.g., handling cross-origin requests if needed)
chrome.runtime.onInstalled.addListener(() => {
  console.log("CBWMap extension installed.");
});
