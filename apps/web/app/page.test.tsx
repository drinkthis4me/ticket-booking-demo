import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import HomePage from "./page";

describe("HomePage", () => {
  it("renders the sample booking details", async () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { level: 1, name: "Ticket Booking Demo" })).toBeDefined();
    expect(screen.getByText(/Sample Event/i)).toBeDefined();
  });
});
