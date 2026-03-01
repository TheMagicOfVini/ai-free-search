/*
 * AI-Free Search - Content Script
 * Hybrid approach: CSS attribute selectors + JS text-based heading detection.
 * Text matching is resilient to Google rotating jsname/class values.
 */

(function () {
  "use strict";

  const DISABLED_CLASS = "ai-free-search-disabled";
  const HIDDEN_ATTR = "data-ai-free-hidden";

  // Attribute-based selectors (may break when Google rotates values)
  const ATTR_SELECTORS = [
    'div[data-attrid="AIOverview"]',
    'div[data-md="AIOverview"]',
    '[aria-label="AI Overview"]',
  ];

  const COMBINED_ATTR_SELECTOR = ATTR_SELECTORS.join(", ");

  // Text patterns to match in headings (multilingual)
  const AI_HEADING_PATTERNS = [
    /^ai overview$/i,
    /^ai-generated$/i,
    /^ai mode$/i,
    /^übersicht mit ki$/i,       // German
    /^ai による概要$/i,            // Japanese
    /^vue d'ensemble de l'ia$/i, // French
    /^panoramica ai$/i,          // Italian
    /^visão geral da ia$/i,      // Portuguese
    /^descripción general de ia$/i, // Spanish
    /^обзор от ии$/i,            // Russian
  ];

  function isDisabled() {
    return document.documentElement.classList.contains(DISABLED_CLASS);
  }

  function applyState(enabled) {
    if (enabled) {
      document.documentElement.classList.remove(DISABLED_CLASS);
      hideAllAIElements();
    } else {
      document.documentElement.classList.add(DISABLED_CLASS);
      restoreAllHidden();
    }
  }

  // Find the nearest meaningful container to hide (walk up to a direct child of #rso or #rcnt)
  function findHideTarget(el) {
    let current = el;
    while (current && current.parentElement) {
      const parent = current.parentElement;
      if (parent.id === "rso" || parent.id === "rcnt" || parent.id === "search") {
        return current;
      }
      // Don't walk above body
      if (parent === document.body || parent === document.documentElement) {
        return el;
      }
      current = parent;
    }
    return el;
  }

  function hideElement(el) {
    const target = findHideTarget(el);
    if (target.getAttribute(HIDDEN_ATTR) === "true") return;
    target.setAttribute(HIDDEN_ATTR, "true");
    target.style.setProperty("display", "none", "important");
  }

  function restoreAllHidden() {
    const hidden = document.querySelectorAll(`[${HIDDEN_ATTR}="true"]`);
    for (const el of hidden) {
      el.removeAttribute(HIDDEN_ATTR);
      el.style.removeProperty("display");
    }
  }

  // Text-based detection: find headings containing AI Overview text
  function findAIHeadings() {
    const headings = document.querySelectorAll("h1, h2, h3, [role='heading']");
    const found = [];
    for (const heading of headings) {
      const text = heading.textContent.trim();
      for (const pattern of AI_HEADING_PATTERNS) {
        if (pattern.test(text)) {
          found.push(heading);
          break;
        }
      }
    }
    return found;
  }

  function hideAllAIElements() {
    if (isDisabled()) return;

    // 1. Attribute-based hiding
    const attrElements = document.querySelectorAll(COMBINED_ATTR_SELECTOR);
    for (const el of attrElements) {
      hideElement(el);
    }

    // 2. Text-based heading detection (primary method)
    const aiHeadings = findAIHeadings();
    for (const heading of aiHeadings) {
      hideElement(heading);
    }
  }

  // Load initial state (default: enabled)
  chrome.storage.local.get({ enabled: true }, function (result) {
    applyState(result.enabled);
  });

  // Listen for toggle messages from popup
  chrome.runtime.onMessage.addListener(function (message) {
    if (message.type === "toggle") {
      applyState(message.enabled);
    }
  });

  // Run immediately on whatever DOM exists
  hideAllAIElements();

  // MutationObserver to catch dynamically injected AI elements
  const observer = new MutationObserver(function (mutations) {
    if (isDisabled()) return;

    let shouldScan = false;
    for (const mutation of mutations) {
      if (mutation.addedNodes.length > 0) {
        shouldScan = true;
        break;
      }
    }

    if (shouldScan) {
      hideAllAIElements();
    }
  });

  function startObserving() {
    observer.observe(document.body, { childList: true, subtree: true });
    // Initial full scan once DOM is ready
    hideAllAIElements();
  }

  if (document.body) {
    startObserving();
  } else {
    document.addEventListener("DOMContentLoaded", startObserving);
  }
})();
