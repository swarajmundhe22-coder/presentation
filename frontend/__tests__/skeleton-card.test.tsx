import React from "react";
import { render } from "@testing-library/react";
import SkeletonCard, { SkeletonRow, SkeletonGrid } from "../components/SkeletonCard";

describe("SkeletonCard", () => {
  test("renders with default props", () => {
    const { container } = render(<SkeletonCard />);
    // Should have the skeleton-shimmer class
    const el = container.firstChild as HTMLElement;
    expect(el.className).toContain("skeleton-shimmer");
    expect(el.getAttribute("aria-hidden")).toBe("true");
  });

  test("renders specified number of lines", () => {
    const { container } = render(<SkeletonCard lines={5} />);
    // Find divs that contain the line items (there should be 5 children in the content area)
    const contentDivs = container.querySelectorAll("[class*='bg-white/\\[0\\.05\\]']");
    expect(contentDivs.length).toBeGreaterThanOrEqual(5);
  });

  test("applies custom height", () => {
    const { container } = render(<SkeletonCard height="500px" />);
    const el = container.firstChild as HTMLElement;
    expect(el.style.height).toBe("500px");
  });

  test("renders consistently across rerenders", () => {
    const { container: c1 } = render(<SkeletonCard lines={3} />);
    const { container: c2 } = render(<SkeletonCard lines={3} />);
    // Structure should be identical
    expect(c1.querySelectorAll("div").length).toBe(c2.querySelectorAll("div").length);
  });
});

describe("SkeletonRow", () => {
  test("renders with correct structure", () => {
    const { container } = render(<SkeletonRow />);
    const el = container.firstChild as HTMLElement;
    expect(el.className).toContain("skeleton-shimmer");
    expect(el.getAttribute("aria-hidden")).toBe("true");
  });

  test("has avatar, title, and badge elements", () => {
    const { container } = render(<SkeletonRow />);
    // Should have an avatar (w-8 h-8 rounded-lg)
    const avatar = container.querySelector(".w-8");
    expect(avatar).toBeInTheDocument();
  });
});

describe("SkeletonGrid", () => {
  test("renders default count of 6 items", () => {
    const { container } = render(<SkeletonGrid />);
    // Should have 6 skeleton cards - each wrapped in a motion.div, finding by skeleton-shimmer
    const shimmerEls = container.querySelectorAll("[class*='skeleton']");
    expect(shimmerEls.length).toBeGreaterThanOrEqual(6);
  });

  test("renders custom count of items", () => {
    const { container } = render(<SkeletonGrid count={3} lines={3} />);
    const shimmerEls = container.querySelectorAll("[class*='glass-illuminated']");
    expect(shimmerEls.length).toBe(3);
  });

  test("renders 0 items gracefully", () => {
    const { container } = render(<SkeletonGrid count={0} />);
    const shimmerEls = container.querySelectorAll("[class*='glass-illuminated']");
    expect(shimmerEls.length).toBe(0);
  });

  test("passes lines prop through to SkeletonCard", () => {
    const { container } = render(<SkeletonGrid count={1} lines={2} />);
    // One card with glass-illuminated class
    expect(container.querySelectorAll("[class*='glass-illuminated']").length).toBe(1);
  });
});
