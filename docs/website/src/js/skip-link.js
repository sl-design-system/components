/**
 * Moves focus to the main content when the skip link is followed. This is done in code instead of
 * following the link, so the URL keeps no hash.
 */
const skipLink = document.querySelector('.skip-link');

skipLink?.addEventListener('click', event => {
  const main = document.querySelector('#main-content, main');
  if (!main) {
    return;
  }

  event.preventDefault();

  if (!main.hasAttribute('tabindex')) {
    main.tabIndex = -1;
  }

  main.focus();
});

// Links only follow Enter, but people expect Space to work too instead of scrolling the page.
skipLink?.addEventListener('keydown', event => {
  if (event.key === ' ') {
    event.preventDefault();
    skipLink.click();
  }
});
