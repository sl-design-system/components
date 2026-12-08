(function () {
  'use strict';

  const STORAGE_KEY = 'storybook-roots-expanded';

  // Get stored preference (default to true = expanded when no preference exists)
  function getStoredPreference() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      // If null/undefined, default to true (expanded)
      if (stored === null) {
        return true;
      }
      return stored === 'true';
    } catch (e) {
      return true;
    }
  }

  // Save preference to localStorage
  function savePreference(expanded) {
    try {
      localStorage.setItem(STORAGE_KEY, expanded.toString());
    } catch (e) {
      console.error('Error saving preference:', e);
    }
  }

  // Find the scrollable container of the sidebar tree. The tree is virtualized
  // (only visible rows exist in the DOM), so we need to scroll through it to
  // reach all root folders.
  function getScroller() {
    let element = document.querySelector('#storybook-explorer-tree [role="treegrid"]');

    while (element && element !== document.body) {
      if (/(auto|scroll)/.test(getComputedStyle(element).overflowY)) {
        return element;
      }
      element = element.parentElement;
    }

    return null;
  }

  function isScrolledToBottom(scroller) {
    return !scroller || scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
  }

  // Get the id of the currently active story, either from the selected row
  // (if rendered) or from the URL.
  function getActiveStoryId() {
    const selectedItem = document.querySelector('#storybook-explorer-tree [data-selected="true"]');
    if (selectedItem) {
      return selectedItem.getAttribute('data-item-id');
    }

    const path = new URLSearchParams(window.location.search).get('path');
    return path ? path.split('/').pop() : null;
  }

  // Sidebar item ids are hierarchical ("root-group-component--story"), so the
  // active story's root folder is a prefix of the story id.
  function isActiveRoot(rootId, activeStoryId) {
    return !!activeStoryId && (activeStoryId === rootId || activeStoryId.startsWith(`${rootId}-`));
  }

  // Toggle all root folders by clicking their chevron buttons, scrolling
  // through the virtualized tree to reach off-screen roots.
  function toggleAll(expand) {
    const scroller = getScroller(),
      startScrollTop = scroller ? scroller.scrollTop : 0,
      activeStoryId = expand ? null : getActiveStoryId();

    const toggleItems = () => {
      try {
        const rows = Array.from(
          document.querySelectorAll(
            `#storybook-explorer-tree [data-nodetype="root"][aria-expanded="${expand ? 'false' : 'true'}"]`
          )
        ).filter(row => expand || !isActiveRoot(row.getAttribute('data-item-id'), activeStoryId));

        if (rows.length > 0) {
          rows.forEach(row => row.querySelector('button[slot="chevron"]')?.click());
          setTimeout(toggleItems, 100);
        } else if (scroller && !isScrolledToBottom(scroller)) {
          // No matching roots in view; scroll down to render the next batch
          scroller.scrollTop += scroller.clientHeight;
          setTimeout(toggleItems, 100);
        } else {
          if (scroller) {
            scroller.scrollTop = startScrollTop;
          }
          savePreference(expand);
        }
      } catch (e) {
        console.error(`Error ${expand ? 'expanding' : 'collapsing'} folders:`, e);
      }
    };
    toggleItems();
  }

  // Expand all root folders
  function expandAll() {
    toggleAll(true);
  }

  // Collapse all root folders, except the active story's folder
  function collapseAll() {
    toggleAll(false);
  }

  // Apply stored preference on load
  function applyStoredPreference() {
    const explorerTree = document.querySelector('#storybook-explorer-tree');
    if (!explorerTree) {
      setTimeout(applyStoredPreference, 100);
      return;
    }

    const shouldExpand = getStoredPreference();

    // Wait a bit for the tree to be fully rendered and current story to be selected
    setTimeout(() => {
      if (shouldExpand) {
        expandAll();
      } else {
        // Collapse roots but preserve the currently active story's folder
        collapseAll();
      }
    }, 500);
  }

  // Add control buttons to the sidebar
  function addSidebarControls() {
    const explorerTree = document.querySelector('#storybook-explorer-tree');
    if (!explorerTree) {
      setTimeout(addSidebarControls, 100);
      return;
    }

    // Check if controls already exist
    if (document.querySelector('.sidebar-toggle-buttons')) {
      return;
    }

    // Find the sidebar container
    const sidebarContainer = explorerTree.parentElement;
    if (!sidebarContainer) {
      return;
    }

    // Create header with buttons
    const header = document.createElement('div');
    header.className = 'sidebar-header';

    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'sidebar-toggle-buttons';

    const expandBtn = document.createElement('button');
    expandBtn.className = 'sidebar-toggle-btn';
    expandBtn.textContent = '↓ Expand All';
    expandBtn.title = 'Expand all root folders';
    expandBtn.onclick = expandAll;

    const collapseBtn = document.createElement('button');
    collapseBtn.className = 'sidebar-toggle-btn';
    collapseBtn.textContent = '→ Collapse All';
    collapseBtn.title = 'Collapse all root folders';
    collapseBtn.onclick = collapseAll;

    buttonContainer.appendChild(expandBtn);
    buttonContainer.appendChild(collapseBtn);
    header.appendChild(buttonContainer);

    // Insert header before the explorer tree
    sidebarContainer.insertBefore(header, explorerTree);
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      addSidebarControls();
      applyStoredPreference();
    });
  } else {
    addSidebarControls();
    applyStoredPreference();
  }

  // Also try on window load as a fallback
  window.addEventListener('load', () => {
    setTimeout(() => {
      addSidebarControls();
      applyStoredPreference();
    }, 500);
  });

  // Expose functions globally for keyboard shortcuts or console access
  window.storybookExpandAll = expandAll;
  window.storybookCollapseAll = collapseAll;
})();
