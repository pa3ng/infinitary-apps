import { readdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { describe, expect, it } from "vitest";

// INA-3's approved plan: the app sends nothing to its author about how it is
// used or what it works on. The hosts below are the whole list of author
// hosts the source may name: page links a person opens in a browser, the
// update feed an installed copy reads, and the phone relay that carries a
// paired phone's sealed cards (docs/sharing.md). Any other getinfinitary.com
// host, such as an analytics endpoint, fails here.
const ALLOWED_HOSTS = new Set([
  "getinfinitary.com",
  "docs.getinfinitary.com",
  "downloads.getinfinitary.com",
  "push.getinfinitary.com",
]);

const SOURCE_ROOTS = ["src", "scripts", "electron.vite.config.ts"];
const SOURCE_EXTENSIONS = new Set([".ts", ".tsx", ".mts", ".js", ".mjs", ".sh"]);
const ROOT = join(__dirname, "..");

function sourceFiles(path: string): string[] {
  const absolute = join(ROOT, path);
  let entries: import("node:fs").Dirent[];
  try {
    entries = readdirSync(absolute, { withFileTypes: true });
  } catch {
    return SOURCE_EXTENSIONS.has(extname(path)) ? [path] : [];
  }
  return entries.flatMap((entry) =>
    entry.isDirectory()
      ? entry.name === "node_modules"
        ? []
        : sourceFiles(join(path, entry.name))
      : SOURCE_EXTENSIONS.has(extname(entry.name))
        ? [join(path, entry.name)]
        : [],
  );
}

const AUTHOR_HOST = /\b(?:[a-z0-9-]+\.)*getinfinitary\.com\b/gi;

/** Every author host a text names, with the file that names it. */
function authorHostsNamed(files: Record<string, string>): { file: string; host: string }[] {
  return Object.entries(files).flatMap(([file, text]) =>
    [...text.matchAll(AUTHOR_HOST)]
      .map((match) => match[0].toLowerCase())
      .filter((host) => !ALLOWED_HOSTS.has(host))
      .map((host) => ({ file, host })),
  );
}

describe("the source names no author host beyond the allowed ones", () => {
  it("finds a reintroduced analytics host in a source file", () => {
    expect(
      authorHostsNamed({
        "src/core/analytics.ts": 'const url = "https://stats.getinfinitary.com/api/send";',
        "src/shared/sitePages.ts": 'export const PAGE = "https://getinfinitary.com/privacy/";',
        "src/core/phonePush.ts": 'const relay = "https://push.getinfinitary.com/v1";',
      }),
    ).toEqual([{ file: "src/core/analytics.ts", host: "stats.getinfinitary.com" }]);
  });

  it("holds for every source file under src, scripts and the build config", () => {
    const files = Object.fromEntries(
      SOURCE_ROOTS.flatMap((root) => sourceFiles(root)).map((file) => [
        file,
        readFileSync(join(ROOT, file), "utf8"),
      ]),
    );
    expect(Object.keys(files).length).toBeGreaterThan(500);
    expect(authorHostsNamed(files)).toEqual([]);
  });

  it("sends no Infinitary-Active mark", () => {
    const files = SOURCE_ROOTS.flatMap((root) => sourceFiles(root));
    const marked = files.filter((file) =>
      /Infinitary-Active/i.test(readFileSync(join(ROOT, file), "utf8")),
    );
    expect(marked).toEqual([]);
  });
});
