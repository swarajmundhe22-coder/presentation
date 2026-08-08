import React from "react";
import { render, screen } from "@testing-library/react";

// Mock framer-motion to render children without animation
jest.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: Record<string, unknown>) =>
      React.createElement("div", props, children as React.ReactNode),
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) =>
    React.createElement(React.Fragment, null, children),
}));

// Import after mocking - use a simple import
import { ChartBar } from "../pages/dashboard";

type TestDatum = { name: string; count: number };

describe("ChartBar", () => {
  const data: TestDatum[] = [
    { name: "Item A", count: 100 },
    { name: "Item B", count: 200 },
    { name: "Item C", count: 50 },
  ];

  it("renders all data items", () => {
    const { container } = render(
      <ChartBar<TestDatum>
        data={data}
        labelKey="name"
        valueKey="count"
        maxValue={200}
      />
    );

    // Should render all item labels
    expect(screen.getByText("Item A")).toBeInTheDocument();
    expect(screen.getByText("Item B")).toBeInTheDocument();
    expect(screen.getByText("Item C")).toBeInTheDocument();

    // Should render all numeric values
    expect(screen.getByText("100")).toBeInTheDocument();
    expect(screen.getByText("200")).toBeInTheDocument();
    expect(screen.getByText("50")).toBeInTheDocument();
  });

  it("applies custom color class", () => {
    const { container } = render(
      <ChartBar<TestDatum>
        data={data}
        labelKey="name"
        valueKey="count"
        maxValue={200}
        color="bg-custom-color"
      />
    );

    // Check that the color class is applied to bar elements
    const bars = container.querySelectorAll(".bg-custom-color");
    expect(bars.length).toBeGreaterThan(0);
  });

  it("handles empty data gracefully", () => {
    const { container } = render(
      <ChartBar<TestDatum>
        data={[]}
        labelKey="name"
        valueKey="count"
        maxValue={200}
      />
    );

    // Should render empty container with no errors
    const rows = container.querySelectorAll(".data-row");
    expect(rows.length).toBe(0);
  });

  it("works with single item", () => {
    render(
      <ChartBar<TestDatum>
        data={[{ name: "Single", count: 1 }]}
        labelKey="name"
        valueKey="count"
        maxValue={1}
      />
    );

    expect(screen.getByText("Single")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("renders with different label/value key names", () => {
    type AltDatum = { label: string; value: number };
    const altData: AltDatum[] = [{ label: "Test", value: 42 }];

    render(
      <ChartBar<AltDatum>
        data={altData}
        labelKey="label"
        valueKey="value"
        maxValue={100}
      />
    );

    expect(screen.getByText("Test")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
  });

  it("does not throw when maxValue is 0", () => {
    expect(() =>
      render(
        <ChartBar<TestDatum>
          data={[{ name: "Zero", count: 0 }]}
          labelKey="name"
          valueKey="count"
          maxValue={0}
        />
      )
    ).not.toThrow();
  });
});
