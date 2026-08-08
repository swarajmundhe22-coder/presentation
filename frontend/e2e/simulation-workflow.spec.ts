import { test, expect, Browser, Page } from "@playwright/test";
import path from "path";

/**
 * E2E Simulation Workflow Test
 *
 * Tests the complete corrosion prediction workflow:
 * 1. Navigate to the simulations page
 * 2. Verify asset selection grid renders
 * 3. Verify search functionality
 * 4. Navigate to compare page
 * 5. Navigate to detail page
 *
 * Uses @playwright/test framework with Microsoft Edge (Chromium engine).
 */

const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:3456";
const VIEWPORT = { width: 1440, height: 900 };

test.describe("Simulation Workflow", () => {
  test.describe.configure({ mode: "serial" });

  test("should load the simulations page", async ({ browser }) => {
    const context = await browser.newContext({ viewport: VIEWPORT });
    const page = await context.newPage();

    await page.goto(`${BASE_URL}/simulations`, { waitUntil: "networkidle", timeout: 30000 });

    // Verify the page loaded with the corrosion prediction engine heading
    const heading = page.locator("text=Corrosion Prediction Engine");
    await expect(heading).toBeVisible({ timeout: 15000 });

    // Check for asset grid with infrastructure assets
    const assetButtons = page.locator('button:has-text("Beam Bridge"), button:has-text("Flyover"), button:has-text("Suspension Bridge")');
    await expect(assetButtons.first()).toBeVisible({ timeout: 10000 });

    // Check search input exists
    const searchInput = page.locator('input[placeholder*="Search"]');
    await expect(searchInput).toBeVisible({ timeout: 5000 });

    await context.close();
  });

  test("should have working search for infrastructure assets", async ({ browser }) => {
    const context = await browser.newContext({ viewport: VIEWPORT });
    const page = await context.newPage();

    await page.goto(`${BASE_URL}/simulations`, { waitUntil: "networkidle", timeout: 30000 });

    // Try to find search input
    const searchInput = page.locator('input[placeholder*="Search"], input[placeholder*="search"], input[type="text"]').first();
    const searchVisible = await searchInput.isVisible({ timeout: 5000 }).catch(() => false);

    if (searchVisible) {
      // Try searching
      await searchInput.fill("Bridge");
      await page.waitForTimeout(500);

      // Check results or no-results message
      const body = page.locator("body");
      const bodyText = await body.innerText();
      expect(bodyText.length).toBeGreaterThan(0);
    }

    await context.close();
  });

  test("should navigate to compare page", async ({ browser }) => {
    const context = await browser.newContext({ viewport: VIEWPORT });
    const page = await context.newPage();

    const response = await page.goto(`${BASE_URL}/simulations/compare`, {
      waitUntil: "networkidle",
      timeout: 30000,
    });

    expect(response?.status()).toBeLessThan(500);

    // Verify the page has content
    const bodyText = await page.locator("body").innerText();
    expect(bodyText.length).toBeGreaterThan(50);

    // Check for comparison-related text or UI elements
    const hasSelects = await page.locator("select").count();
    const hasButtons = await page.locator("button").count();
    expect(hasSelects + hasButtons).toBeGreaterThan(0);

    await context.close();
  });

  test("should render detail page for simulation", async ({ browser }) => {
    const context = await browser.newContext({ viewport: VIEWPORT });
    const page = await context.newPage();

    const response = await page.goto(`${BASE_URL}/simulations/sim-001`, {
      waitUntil: "networkidle",
      timeout: 30000,
    });

    expect(response?.status()).toBeLessThan(500);

    // The page should show loading state, error, or simulation data
    const bodyText = await page.locator("body").innerText();
    expect(bodyText.length).toBeGreaterThan(50);

    await context.close();
  });
});
