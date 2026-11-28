import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { FetchError } from "ofetch";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api/client-http", () => ({
  clientApiRequest: vi.fn(),
}));

import { clientApiRequest } from "@/lib/api/client-http";
import { routes } from "@/lib/routes";

import { VerifyEmail } from "./verify-email";

const SUCCESS_COPY = "Email verified. Sign in and start booking tickets.";
const EXPIRED_COPY = "Link expired. Enter your email and we’ll send a new verification link.";
const ERROR_COPY =
  "We couldn’t verify your email. Enter your email and we’ll send a new verification link.";

function deferred<T>() {
  let resolve!: (value: T) => void;

  const promise = new Promise<T>((res) => {
    resolve = res;
  });

  return { promise, resolve };
}

function fetchError(status: number) {
  return Object.assign(new FetchError(`Request failed with ${status}`, { cause: undefined }), {
    status,
  });
}

function fillEmail(value: string) {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value } });
}

function expectResendForm() {
  expect(screen.getByLabelText("Email")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Send a new link" })).toBeTruthy();
}

async function expectErrorState() {
  const alert = await screen.findByRole("alert");

  expect(alert.textContent).toContain(ERROR_COPY);
  expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Contact support" }).getAttribute("href")).toBe(
    routes.support,
  );
  expectResendForm();
  expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull();

  return alert;
}

describe("VerifyEmail", () => {
  beforeEach(() => {
    vi.mocked(clientApiRequest).mockReset();
  });

  it("shows the pending button without a spinner and verifies the token with an AbortSignal", async () => {
    const pending = deferred<void>();

    vi.mocked(clientApiRequest).mockReturnValue(pending.promise as never);

    const { unmount } = render(<VerifyEmail token="abc123" />);
    const button = screen.getByRole("button", { name: "Verifying…" });

    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.querySelector("svg")).toBeNull();
    expect(screen.queryByText("Verifying your email...")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();

    await waitFor(() =>
      expect(clientApiRequest).toHaveBeenCalledWith("/auth/email-verification/verify", {
        method: "POST",
        body: { token: "abc123" },
        signal: expect.any(AbortSignal),
      }),
    );

    const signal = vi.mocked(clientApiRequest).mock.calls[0]?.[1]?.signal;

    expect(signal).toBeInstanceOf(AbortSignal);
    expect(signal?.aborted).toBe(false);

    unmount();

    expect(signal?.aborted).toBe(true);
  });

  it("shows the public success copy and a single sign-in link", async () => {
    vi.mocked(clientApiRequest).mockResolvedValue(undefined);

    render(<VerifyEmail token="abc123" />);

    expect(await screen.findByText(SUCCESS_COPY)).toBeTruthy();
    expect(screen.getAllByText(SUCCESS_COPY)).toHaveLength(1);
    expect(screen.getAllByRole("link", { name: "Sign in" })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe(routes.signIn);
    expect(screen.queryByRole("link", { name: "Buy tickets" })).toBeNull();
  });

  it("shows the expired copy and the public resend form", async () => {
    vi.mocked(clientApiRequest).mockRejectedValue(fetchError(400));

    render(<VerifyEmail token="expired" />);

    expect(await screen.findByText(EXPIRED_COPY)).toBeTruthy();
    expectResendForm();
    expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("blocks empty and invalid email addresses before sending", async () => {
    vi.mocked(clientApiRequest).mockRejectedValue(fetchError(400));

    render(<VerifyEmail token="expired" />);

    await screen.findByText(EXPIRED_COPY);

    fireEvent.click(screen.getByRole("button", { name: "Send a new link" }));
    expect(await screen.findByText("Enter your email address.")).toBeTruthy();

    fillEmail("not-an-email");
    fireEvent.click(screen.getByRole("button", { name: "Send a new link" }));
    expect(
      await screen.findByText("Enter a valid email address, like name@example.com."),
    ).toBeTruthy();

    expect(clientApiRequest).toHaveBeenCalledTimes(1);
  });

  it("resends from the expired state, confirms, and starts the cooldown", async () => {
    vi.mocked(clientApiRequest).mockRejectedValueOnce(fetchError(400));
    vi.mocked(clientApiRequest).mockResolvedValueOnce(undefined);

    render(<VerifyEmail token="expired" />);

    await screen.findByText(EXPIRED_COPY);
    fillEmail("alex@example.com");
    fireEvent.click(screen.getByRole("button", { name: "Send a new link" }));

    await waitFor(() =>
      expect(clientApiRequest).toHaveBeenCalledWith("/auth/email-verification/send", {
        method: "POST",
        body: { email: "alex@example.com" },
      }),
    );

    expect(await screen.findByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Sent.")).toBeTruthy();
    expect(screen.getByText("Check spam if you don't see it within a minute.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    const cooldownButton = screen.getByRole("button", { name: /Send a new link in 45\s?s/ });

    expect(cooldownButton.textContent).toBe("Send a new link in 45s");
    expect((cooldownButton as HTMLButtonElement).disabled).toBe(true);
    expect(cooldownButton.querySelector("span.tabular")?.textContent).toBe("45");
  });

  it("keeps the resend form available when sending fails", async () => {
    vi.mocked(clientApiRequest).mockRejectedValueOnce(fetchError(400));
    vi.mocked(clientApiRequest).mockRejectedValueOnce(new Error("offline"));

    render(<VerifyEmail token="expired" />);

    await screen.findByText(EXPIRED_COPY);
    fillEmail("alex@example.com");
    fireEvent.click(screen.getByRole("button", { name: "Send a new link" }));

    await waitFor(() => expect(clientApiRequest).toHaveBeenCalledTimes(2));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByText("Check spam if you don't see it within a minute.")).toBeNull();
    expect(
      (screen.getByRole("button", { name: "Send a new link" }) as HTMLButtonElement).disabled,
    ).toBe(false);
  });

  it("shows the public error alert with a support link and resend form", async () => {
    vi.mocked(clientApiRequest).mockRejectedValue(new Error("boom"));

    render(<VerifyEmail token="abc123" />);

    await expectErrorState();
  });

  it("maps non-400 FetchError failures to the public error state", async () => {
    vi.mocked(clientApiRequest).mockRejectedValue(fetchError(500));

    render(<VerifyEmail token="abc123" />);

    await expectErrorState();
  });

  it("shows the error state without calling the API when the token is missing", () => {
    render(<VerifyEmail token="" />);

    expect(clientApiRequest).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain(ERROR_COPY);
    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeTruthy();
    expectResendForm();
    expect(screen.getByRole("link", { name: "Contact support" }).getAttribute("href")).toBe(
      routes.support,
    );
    expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull();
  });
});
