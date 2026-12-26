/** Canonical OpenAPI tag names and descriptions, shared by setup and controllers. */
export const API_TAGS = {
  Authentication: {
    name: "Authentication",
    description: "Registration, sign-in, and password management.",
  },
  Sessions: {
    name: "Sessions",
    description: "List and revoke browser sessions.",
  },
  EmailVerification: {
    name: "Email verification",
    description: "Send and confirm verification links.",
  },
  PasswordReset: {
    name: "Password reset",
    description: "Request and confirm password resets.",
  },
  Users: {
    name: "Users",
    description: "The signed-in user's profile.",
  },
  Health: {
    name: "Health",
    description: "Liveness probe for orchestrators and load balancers.",
  },
  Catalog: {
    name: "Catalog",
    description: "Curated events and categories for the front page.",
  },
  Events: {
    name: "Events",
    description: "Public event browsing, filtering, and event details.",
  },
  Holds: {
    name: "Holds",
    description: "Temporary seat holds for checkout.",
  },
  Bookings: {
    name: "Bookings",
    description: "Purchased bookings and tickets.",
  },
} as const;
