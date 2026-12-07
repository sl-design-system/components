/**
 * Filters the cards on the components overview page by search query, status and category. The cards
 * are rendered by Eleventy; this only shows and hides them and keeps the counts up to date. Runs
 * for the first page, and again for the content that `<doc-site-nav>` swaps in when navigating to
 * another page.
 */
export function setUpComponentsOverview(root) {
  const search = root.querySelector('#component-search'),
    statusGroup = root.querySelector('#component-status'),
    categorySelect = root.querySelector('#component-category');

  if (!search || !statusGroup || !categorySelect) {
    return;
  }

  const items = Array.from(root.querySelectorAll('.component-cards > li')),
    list = root.querySelector('.component-cards'),
    empty = root.querySelector('.components-overview-empty'),
    results = root.querySelector('#component-results'),
    statusButtons = Array.from(statusGroup.querySelectorAll('sl-toggle-button'));

  let query = '',
    status = 'all',
    category = 'all';

  const update = () => {
    const q = query.trim().toLowerCase();

    // The status counts reflect the query and category, so they tell you what each status would show
    const matching = items.filter(
      item =>
        (!q || item.dataset.name.includes(q) || item.dataset.tag.includes(q)) &&
        (category === 'all' || item.dataset.category === category)
    );

    statusGroup.querySelectorAll('[data-count]').forEach(count => {
      const value = count.dataset.count;
      count.textContent = String(
        value === 'all'
          ? matching.length
          : matching.filter(item => item.dataset.status === value).length
      );
    });

    let visible = 0;
    items.forEach(item => {
      const show = matching.includes(item) && (status === 'all' || item.dataset.status === status);
      item.hidden = !show;
      visible += show ? 1 : 0;
    });

    list.hidden = visible === 0;
    empty.hidden = visible > 0;
    results.textContent =
      visible === items.length
        ? `Showing all ${items.length} components`
        : `Showing ${visible} of ${items.length} components`;
  };

  const setStatus = value => {
    status = value;
    statusButtons.forEach(button => (button.pressed = button.dataset.status === value));
    update();
  };

  search.addEventListener('sl-search', event => {
    query = event.detail ?? '';
    update();
  });

  // Filter while typing too, not only after the search field's debounce
  search.addEventListener('input', () => {
    query = search.value?.toString() ?? '';
    update();
  });

  statusGroup.addEventListener('sl-toggle', event => {
    const button = event.target.closest('sl-toggle-button');

    // Keep exactly one status pressed: pressing the active one again doesn't clear it
    setStatus(event.detail ? button.dataset.status : status);
  });

  categorySelect.addEventListener('sl-change', event => {
    category = event.detail ?? 'all';
    update();
  });

  root.querySelector('#component-clear-filters')?.addEventListener('click', () => {
    query = '';
    search.value = '';
    category = 'all';
    categorySelect.value = 'all';
    setStatus('all');
    search.focus();
  });

  update();
}
