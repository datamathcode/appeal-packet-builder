import '@testing-library/jest-dom/vitest'
import { vi } from 'vitest'

// jsdom lacks IntersectionObserver; affectUI's reveal-on-scroll (grid-background)
// uses it. The stub keeps observe/unobserve/disconnect as no-ops so renders work;
// reveal simply never fires in tests, which only assert content.
class IntersectionObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): [] {
    return []
  }
  root = null
  rootMargin = ''
  thresholds: number[] = []
}
vi.stubGlobal('IntersectionObserver', IntersectionObserverStub)

// jsdom also lacks ResizeObserver; notification-stack measures its notices
// with one. No-op stub: heights simply never report in tests.
class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
vi.stubGlobal('ResizeObserver', ResizeObserverStub)