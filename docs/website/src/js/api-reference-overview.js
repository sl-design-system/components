/**
 * Filters the elements on the API reference overview by element or package name, and by status. The
 * table is rendered by Eleventy; this only shows and hides rows and keeps the counts up to date.
 * Runs for the first page, and again for the content that `<doc-site-nav>` swaps in when navigating
 * to another page.
 */
export function setUpApiReferenceOverview(root) {
  const search = root.querySelector('#element-search'),
    statusGroup = root.querySelector('#element-status');

  if (!search || !statusGroup) {
    return;
  }

  const table = root.querySelector('.api-reference-overview-table'),
    groups = Array.from(table.querySelectorAll('tbody[data-package]')),
    rows = Array.from(table.querySelectorAll('tr[data-tag]')),
    empty = root.querySelector('.api-reference-overview-empty'),
    results = root.querySelector('#element-results'),
    statusButtons = Array.from(statusGroup.querySelectorAll('sl-toggle-button'));

  let query = '',
    status = 'all';

  const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

  const update = () => {
    const q = query.trim().toLowerCase();

    // The status counts reflect the query, so they tell you what each status would show
    const matching = rows.filter(
      row =>
        !q ||
        row.dataset.tag.includes(q) ||
        row.closest('tbody').dataset.package.toLowerCase().includes(q)
    );

    statusGroup.querySelectorAll('[data-count]').forEach(count => {
      const value = count.dataset.count;
      count.textContent = String(
        value === 'all'
          ? matching.length
          : matching.filter(row => row.dataset.status === value).length
      );
    });

    rows.forEach(row => {
      row.hidden = !matching.includes(row) || (status !== 'all' && row.dataset.status !== status);
    });

    let visibleRows = 0,
      visibleGroups = 0;
    groups.forEach(group => {
      const count = group.querySelectorAll('tr[data-tag]:not([hidden])').length;
      group.hidden = count === 0;
      visibleRows += count;
      visibleGroups += count ? 1 : 0;
    });

    table.hidden = visibleRows === 0;
    empty.hidden = visibleRows > 0;
    results.textContent =
      visibleRows === rows.length
        ? `${plural(rows.length, 'custom element')} in ${plural(groups.length, 'package')}`
        : `Showing ${visibleRows} of ${plural(rows.length, 'custom element')} in ${plural(visibleGroups, 'package')}`;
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

  root.querySelector('#element-clear-filters')?.addEventListener('click', () => {
    query = '';
    search.value = '';
    setStatus('all');
    search.focus();
  });
}
