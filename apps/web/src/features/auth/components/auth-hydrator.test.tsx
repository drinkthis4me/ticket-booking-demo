import { render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import type { UserResponse } from "@ticket-booking/types";

import { useAuthStore } from "@/store/auth-store";

import { AuthHydrator } from "./auth-hydrator";

const user: UserResponse = {
  id: "user-1",
  email: "james@example.com",
  emailVerified: false,
  name: null,
  role: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("AuthHydrator", () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null });
  });

  it("seeds the store from the server-confirmed user", async () => {
    render(<AuthHydrator user={user} />);

    await waitFor(() => expect(useAuthStore.getState().user).toEqual(user));
  });

  it("clears a client user when the server reports a guest", async () => {
    useAuthStore.setState({ user });

    render(<AuthHydrator user={null} />);

    await waitFor(() => expect(useAuthStore.getState().user).toBeNull());
  });
});
