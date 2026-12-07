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
      // drawer in an anatomy: they aren't page sections, and replacing them drops their slot.
      // Headings marked with `data-no-anchor` opt out, such as the title of a card.
      if (
        heading.hasAttribute('slot') ||
        heading.hasAttribute('data-no-anchor') ||
        isInCustomElement(heading)
      ) {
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
