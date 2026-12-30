import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ServiceStrip from "./ServiceStrip";

describe("ServiceStrip", () => {
  it("shows only the remaining service items", () => {
    const { container } = render(<ServiceStrip />);

    expect(screen.getByText("7-Day Returns")).toBeTruthy();
    expect(screen.getByText("Official Warranty")).toBeTruthy();
    expect(screen.getByText("Expert Support")).toBeTruthy();

    expect(screen.queryByText("Free Shipping")).toBeNull();
    expect(screen.queryByText("Across Lahore")).toBeNull();
    expect(screen.queryByText("Easy EMI Options")).toBeNull();
    expect(screen.queryByText("On selected bank cards")).toBeNull();

    expect(container.querySelectorAll("svg")).toHaveLength(3);
  });
});
