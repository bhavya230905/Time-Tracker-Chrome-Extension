let activeTabId = null;
let activeStartTime = null;

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function trackTime() {
  if (activeTabId === null || activeStartTime === null) return;

  const endTime = Date.now();
  const timeSpent = endTime - activeStartTime;

  try {
    const tab = await chrome.tabs.get(activeTabId);
    const url = tab.url || "";

    if (!url.startsWith("http")) return;

    const domain = new URL(url).hostname;

    chrome.storage.local.get(["timeData"], (result) => {
      const timeData = result.timeData || {};
      timeData[domain] = (timeData[domain] || 0) + timeSpent;
      chrome.storage.local.set({ timeData });
    });
  } catch (e) {
    // tab might be closed
  }

  activeStartTime = endTime;
}

async function updateActiveTab(tabId) {
  await trackTime();
  activeTabId = tabId;
  activeStartTime = Date.now();
}

// Track when tab is changed
chrome.tabs.onActivated.addListener(({ tabId }) => {
  updateActiveTab(tabId);
});

// Track when window is focused/unfocused
chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    await trackTime();
    activeTabId = null;
    activeStartTime = null;
  } else {
    const tab = await getActiveTab();
    if (tab) updateActiveTab(tab.id);
  }
});

// Track when tab is updated (e.g., URL changes)
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (tab.active && changeInfo.status === "complete") {
    updateActiveTab(tabId);
  }
});

// Polling as fallback (every 15 sec)
setInterval(trackTime, 15000);

// Communication with popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "getTimeData") {
    chrome.storage.local.get(["timeData"], (result) => {
      sendResponse(result.timeData || {});
    });
    return true;
  }

  if (message.type === "clearTimeData") {
    chrome.storage.local.set({ timeData: {} }, () => sendResponse());
    return true;
  }
});
chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL("fullscreen.html") });
});
