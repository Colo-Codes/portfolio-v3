import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
});

// jsdom has no layout engine. cmdk observes the list size and scrolls the
// highlighted item into view.

/** No-op stand-in for `Element.scrollIntoView`, which jsdom doesn't implement. */
Element.prototype.scrollIntoView = function scrollIntoView() {};

globalThis.ResizeObserver ??= class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};
