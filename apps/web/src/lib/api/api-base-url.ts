export function apiBaseUrl(): string {
  const url = (process.env.API_URL ?? "http://localhost:3001").replace(/\/$/, "");

  return `${url}/api/v1`;
}
