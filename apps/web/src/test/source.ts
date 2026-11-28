import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

/** Read web sources from either the repo root or the web package working directory. */
export function readWebSource(relativePath: string): string {
  const sourcePath = [
    resolve(process.cwd(), "apps/web", relativePath),
    resolve(process.cwd(), relativePath),
  ].find((candidate) => existsSync(candidate));

  if (!sourcePath) {
    throw new Error(`Cannot locate web source: ${relativePath}`);
  }

  return readFileSync(sourcePath, "utf8");
}
