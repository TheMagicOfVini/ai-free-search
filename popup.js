/*
 * AI-Free Search - Popup Script
 * Handles the toggle switch and persists state via chrome.storage.local.
 */

(function () {
  "use strict";

  const toggle = document.getElementById("toggle-input");
  const statusText = document.getElementById("status-text");

  function updateUI(enabled) {
    toggle.checked = enabled;
    statusText.textContent = enabled ? "Enabled" : "Disabled";
    statusText.classList.toggle("disabled", !enabled);
  }

  // Load current state
  chrome.storage.local.get({ enabled: true }, function (result) {
    updateUI(result.enabled);
  });

  // Handle toggle
  toggle.addEventListener("change", function () {
    const enabled = toggle.checked;

    chrome.storage.local.set({ enabled: enabled });
    updateUI(enabled);

    // Send message to content script on the active tab
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: "toggle",
          enabled: enabled,
        });
      }
    });
  });
})();
