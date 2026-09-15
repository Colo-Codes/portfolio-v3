import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Testing Library only cleans up on its own when test globals are enabled.
afterEach(() => {
  cleanup();
});

/**
 * Stands in for `ResizeObserver`, which jsdom does not implement. The cmdk
 * library creates one to measure the height of the result list.
 */
class ResizeObserverStub {
  /** Does nothing, because jsdom has no layout to observe. */
  observe() {}
  /** Does nothing, because jsdom has no layout to observe. */
  unobserve() {}
  /** Does nothing, because jsdom has no layout to observe. */
  disconnect() {}
}

globalThis.ResizeObserver ??=
  ResizeObserverStub as unknown as typeof ResizeObserver;

/**
 * Stands in for `Element.scrollIntoView`, which jsdom does not implement. The
 * cmdk library calls it when the highlighted command changes.
 */
Element.prototype.scrollIntoView ??= function scrollIntoView() {};
