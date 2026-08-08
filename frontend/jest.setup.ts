import "@testing-library/jest-dom";

// Polyfill TextEncoder/TextDecoder for jsPDF in jsdom
import { TextEncoder, TextDecoder } from "util";
if (typeof (globalThis as any).TextEncoder === "undefined") {
  (globalThis as any).TextEncoder = TextEncoder;
}
if (typeof (globalThis as any).TextDecoder === "undefined") {
  (globalThis as any).TextDecoder = TextDecoder;
}

process.env.TZ = "UTC";
process.env.NEXT_PUBLIC_API_BASE_URL =
	process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

// Mock IntersectionObserver for framer-motion (JSDOM doesn't provide it)
class MockIntersectionObserver {
	readonly root = null;
	readonly rootMargin = "";
	readonly thresholds: ReadonlyArray<number> = [];
	private callback: IntersectionObserverCallback;
	constructor(callback: IntersectionObserverCallback, _options?: IntersectionObserverInit) {
		this.callback = callback;
	}
	observe(_target: Element) {
		// Simulate immediate visibility
		setTimeout(() => {
			this.callback(
				[{ isIntersecting: true, intersectionRatio: 1, target: _target } as IntersectionObserverEntry],
				this as unknown as IntersectionObserver
			);
		}, 0);
	}
	unobserve(_target: Element) {}
	disconnect() {}
}
Object.defineProperty(globalThis, "IntersectionObserver", {
	writable: true,
	value: MockIntersectionObserver,
});

// Mock ResizeObserver (also missing in JSDOM)
class MockResizeObserver {
	private callback: ResizeObserverCallback;
	constructor(callback: ResizeObserverCallback) {
		this.callback = callback;
	}
	observe(_target: Element) {
		setTimeout(() => {
			this.callback(
				[{ target: _target } as ResizeObserverEntry],
				this as unknown as ResizeObserver
			);
		}, 0);
	}
	unobserve(_target: Element) {}
	disconnect() {}
}
Object.defineProperty(globalThis, "ResizeObserver", {
	writable: true,
	value: MockResizeObserver,
});

// Mock matchMedia
Object.defineProperty(window, "matchMedia", {
	writable: true,
	value: (query: string) => ({
		matches: false,
		media: query,
		onchange: null,
		addEventListener: () => {},
		removeEventListener: () => {},
		dispatchEvent: () => false,
	}),
});

beforeEach(() => {
	jest.useRealTimers();
});

afterEach(() => {
	jest.clearAllTimers();
	window.localStorage.clear();
	window.sessionStorage.clear();
});
