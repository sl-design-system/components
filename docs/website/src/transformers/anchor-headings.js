import slugify from 'slugify';

function createId(text) {
  let slug = slugify(String(text), {
    remove: /[^\w|\s]/g,
    lower: true
  });

  // ids must start with a letter
  if (!/^[a-z]/i.test(slug)) {
    slug = `wa_${slug}`;
  }

  return slug;
}

/**
 * Containers whose headings aren't sections of the page: the titles of steps (`<ol
 * class="steps">`), guide cards and the help panel at the end of a page.
 */
const nonSectionClasses = ['steps', 'guide-card', 'help-panel'];

function isInNonSection(element) {
  for (let parent = element.parentNode; parent?.rawTagName; parent = parent.parentNode) {
    if (nonSectionClasses.some(name => parent.classList?.contains(name))) {
      return true;
    }
  }

  return false;
}

function isInCustomElement(element) {
  for (let parent = element.parentNode; parent?.rawTagName; parent = parent.parentNode) {
    if (parent.rawTagName.includes('-')) {
      return true;
    }
  }

  return false;
}

export function anchorHeadingsTransformer(options = {}) {
  options = {
    container: 'body',
    ...options
  };

  return function (doc) {
    const container = doc.querySelector(options.container);
    if (!container) {
      return;
    }

    container.querySelectorAll('h2, h3').forEach(heading => {
      // Leave headings that are content of a component alone, such as the slotted title of a
      // drawer in an anatomy: they aren't page sections, and replacing them drops their slot. The
      // same goes for the titles of steps and cards.
      if (heading.hasAttribute('slot') || isInCustomElement(heading) || isInNonSection(heading)) {
        return;
      }

      const level = heading.rawTagName === 'h2' ? 2 : 3,
        id = heading.getAttribute('id') || createId(heading.text),
        attrs = ` id="${id}" level="${level}"`,
        inner = `<a href="#${id}">${heading.innerHTML}</a>`;

      heading.replaceWith(`<doc-heading${attrs}>${inner}</doc-heading>`);
    });
  };
}
