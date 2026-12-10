import { mkdir, writeFile, rm } from "fs/promises";
import { execSync } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

/**
 * GitHub Pages is read-only and cannot save edits (Duke hit that error).
 * Publish a tiny redirect site so the shared github.io link lands on the
 * live Vercel app, where everyone shares one Turso database.
 */
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const LIVE_APP = "https://rec-faculty-workflow.vercel.app";
const REPO_BASE = "/REC_Faculty_Workflow";

function redirectHtml(targetPath = "/") {
  const dest = `${LIVE_APP}${targetPath.startsWith("/") ? targetPath : `/${targetPath}`}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta http-equiv="refresh" content="0;url=${dest}" />
  <link rel="canonical" href="${dest}" />
  <title>REC Faculty Workflow</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 2rem; line-height: 1.5; color: #1a1a1a; }
    a { color: #0b5fff; }
  </style>
  <script>
    (function () {
      var live = ${JSON.stringify(LIVE_APP)};
      var base = ${JSON.stringify(REPO_BASE)};
      var path = location.pathname || "/";
      if (path.indexOf(base) === 0) path = path.slice(base.length) || "/";
      if (path.charAt(0) !== "/") path = "/" + path;
      location.replace(live + path + location.search + location.hash);
    })();
  </script>
</head>
<body>
  <p>Opening the live REC Faculty Workflow…</p>
  <p>If you are not redirected, <a href="${dest}">continue here</a>.</p>
</body>
</html>
`;
}

async function main() {
  const sha =
    process.env.GITHUB_SHA?.trim() ||
    execSync("git rev-parse HEAD", { cwd: root, encoding: "utf-8" }).trim();
  const out = path.join(root, "out");
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await mkdir(path.join(out, "intake"), { recursive: true });
  await mkdir(path.join(out, "rppr"), { recursive: true });
  await mkdir(path.join(out, "dashboard"), { recursive: true });
  await mkdir(path.join(out, "views"), { recursive: true });

  const pages = [
    ["index.html", "/"],
    ["404.html", "/"],
    ["intake/index.html", "/intake/"],
    ["rppr/index.html", "/rppr/"],
    ["dashboard/index.html", "/"],
    ["views/index.html", "/"],
  ];
  for (const [file, target] of pages) {
    await writeFile(path.join(out, file), redirectHtml(target));
  }
  await writeFile(path.join(out, "deploy-version.txt"), `${sha}\nredirect:${LIVE_APP}\n`);
  console.log(`GitHub Pages redirect → ${LIVE_APP} (${sha.slice(0, 7)})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
