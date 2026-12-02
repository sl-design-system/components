/**
 * Makes a badge in a pressed toggle button bold, so the count of the selected chip stands out. It
 * follows the `pressed` attribute, so pages don't have to set the badge's emphasis themselves.
 */
const syncBadges = () => {
  document.querySelectorAll('sl-toggle-button sl-badge').forEach(badge => {
    const pressed = badge.closest('sl-toggle-button').hasAttribute('pressed');

    badge.setAttribute('emphasis', pressed ? 'bold' : 'subtle');
  });
};

syncBadges();

// `childList` covers buttons that are added later, such as after an in-app navigation.
new MutationObserver(syncBadges).observe(document.body, {
  attributeFilter: ['pressed'],
  childList: true,
  subtree: true
});
