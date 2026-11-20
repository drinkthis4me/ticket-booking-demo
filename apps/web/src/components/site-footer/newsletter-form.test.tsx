import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NewsletterForm } from "./newsletter-form";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("NewsletterForm", () => {
  it("associates the visible label with the inverse email field", () => {
    render(<NewsletterForm />);

    const input = screen.getByLabelText("Presale codes and on-sale dates");

    expect(input.getAttribute("type")).toBe("email");
    expect(input.className).toContain("border-mist");
    expect(input.className).toContain("bg-transparent");
    expect(input.className).toContain("text-paper");
  });

  it("rejects an invalid email and links the message to the field", () => {
    render(<NewsletterForm />);

    const input = screen.getByLabelText("Presale codes and on-sale dates");

    fireEvent.change(input, { target: { value: "not-an-email" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));

    const message = screen.getByText("Enter a valid email address.");

    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(message.id);
  });

  it("confirms locally without a network request", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    render(<NewsletterForm />);

    const input = screen.getByLabelText("Presale codes and on-sale dates");

    fireEvent.change(input, { target: { value: "james@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));

    expect(screen.getByRole("status").textContent).toBe(
      "Signed up. Presale codes and on-sale dates will go to james@example.com.",
    );
    expect(screen.queryByLabelText("Presale codes and on-sale dates")).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
