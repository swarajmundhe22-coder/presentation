import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import ErrorBoundary from "../components/ErrorBoundary";

// Helper: component that conditionally throws
function createBuggyComponent(initialShouldThrow = false) {
  let shouldThrow = initialShouldThrow;

  function BuggyComponent() {
    if (shouldThrow) {
      throw new Error("Test error message");
    }
    return <div data-testid="normal-render">Everything is fine</div>;
  }

  // Allow changing the throw condition from outside
  BuggyComponent.setShouldThrow = (val: boolean) => {
    shouldThrow = val;
  };

  return BuggyComponent;
}

describe("ErrorBoundary", () => {
  const originalError = console.error;

  beforeEach(() => {
    console.error = jest.fn();
  });

  afterEach(() => {
    console.error = originalError;
  });

  test("renders children when no error occurs", () => {
    render(
      <ErrorBoundary>
        <div data-testid="child">Hello World</div>
      </ErrorBoundary>
    );
    expect(screen.getByTestId("child")).toBeInTheDocument();
    expect(screen.getByText("Hello World")).toBeInTheDocument();
  });

  test("renders default fallback UI when child throws", () => {
    const Buggy = createBuggyComponent(true);

    render(
      <ErrorBoundary>
        <Buggy />
      </ErrorBoundary>
    );

    expect(screen.getByText("Retry")).toBeInTheDocument();
    // UnknownErrorScreen does not display error message text directly
    expect(screen.getByText("Retry")).toBeInTheDocument();
  });

  test("renders custom fallback when provided", () => {
    const Buggy = createBuggyComponent(true);

    render(
      <ErrorBoundary fallback={<div data-testid="custom-fallback">Custom Error UI</div>}>
        <Buggy />
      </ErrorBoundary>
    );

    expect(screen.getByTestId("custom-fallback")).toBeInTheDocument();
    expect(screen.getByText("Custom Error UI")).toBeInTheDocument();
  });

  test("calls onError callback when error occurs", () => {
    const onError = jest.fn();
    const Buggy = createBuggyComponent(true);

    render(
      <ErrorBoundary onError={onError}>
        <Buggy />
      </ErrorBoundary>
    );

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Test error message" }),
      expect.any(Object)
    );
  });

  test("nested error boundaries work independently", () => {
    const Buggy1 = createBuggyComponent(true);
    const Buggy2 = createBuggyComponent(false);

    render(
      <div>
        <ErrorBoundary>
          <Buggy1 />
        </ErrorBoundary>
        <ErrorBoundary>
          <Buggy2 />
        </ErrorBoundary>
      </div>
    );

    // First boundary shows error, second renders normally
    expect(screen.getByText("Retry")).toBeInTheDocument();
    expect(screen.getByTestId("normal-render")).toBeInTheDocument();
  });
});
