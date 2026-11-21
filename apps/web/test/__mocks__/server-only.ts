// Next.js resolves `server-only` internally. Vitest needs a no-op stand-in so
// tests can import server modules without the production guard throwing.
export {};
