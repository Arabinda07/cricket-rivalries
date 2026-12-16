import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = process.cwd();
const CONFIG_PATH = path.join(ROOT, ".tastelab", "tastelab.toml");
const INDEX_HTML_PATH = path.join(ROOT, "index.html");
const SKILLS = [
  "tastelab-calibration",
  "design-system",
  "design-polish",
  "design-lock-in",
] as const;

let failed = false;

function ok(msg: string): void {
  console.log(`  [ok]   ${msg}`);
}

function warn(msg: string): void {
  console.log(`  [warn] ${msg}`);
}

function fail(msg: string): void {
  failed = true;
  console.error(`  [fail] ${msg}`);
}

console.log("\nTasteLab Setup Check — Franchise Circuit\n");

// 1. Check .tastelab/tastelab.toml
if (!fs.existsSync(CONFIG_PATH)) {
  fail("Missing `.tastelab/tastelab.toml`.");
} else {
  const toml = fs.readFileSync(CONFIG_PATH, "utf8");
  ok("Found `.tastelab/tastelab.toml`.");

  const cssMatch = toml.match(/css_files\s*=\s*\[([\s\S]*?)\]/);
  const cssEntries = cssMatch
    ? [...cssMatch[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1])
    : [];
  if (cssEntries.includes("design-tokens.css")) {
    ok(`css_files loads single-source tokens (${cssEntries.join(", ")}).`);
  } else {
    fail("`css_files` in `.tastelab/tastelab.toml` must include `design-tokens.css`.");
  }

  for (const entry of cssEntries) {
    const abs = path.resolve(ROOT, entry);
    if (!abs.startsWith(ROOT + path.sep) && abs !== ROOT) {
      fail(`css_files entry \`${entry}\` escapes repository root.`);
    } else if (!fs.existsSync(abs)) {
      fail(`css_files entry \`${entry}\` does not exist.`);
    }
  }

  const fontMatch = toml.match(/font_urls\s*=\s*\[([\s\S]*?)\]/);
  const fontUrls = fontMatch
    ? [...fontMatch[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1])
    : [];
  if (fontUrls.length === 0) {
    warn("No `font_urls` configured; sketches will fall back to system fonts.");
  } else if (fs.existsSync(INDEX_HTML_PATH)) {
    const html = fs.readFileSync(INDEX_HTML_PATH, "utf8");
    const synced = fontUrls.every((u) => html.includes(u));
    if (synced) {
      ok(`font_urls matches index.html Google Fonts stylesheet (${fontUrls.length} URL).`);
    } else {
      warn("font_urls differs from index.html; verify font families stay aligned.");
    }
  }
}

// 2. Check synced design skills
let allSkillsSynced = true;
for (const skill of SKILLS) {
  const a = path.join(ROOT, ".agents", "skills", skill, "SKILL.md");
  const c = path.join(ROOT, ".claude", "skills", skill, "SKILL.md");
  if (!fs.existsSync(a) || !fs.existsSync(c)) {
    fail(`Missing synced skill \`${skill}\` in .agents/skills or .claude/skills.`);
    allSkillsSynced = false;
  } else if (fs.readFileSync(a, "utf8") !== fs.readFileSync(c, "utf8")) {
    fail(`Skill \`${skill}\` differs between .agents/skills and .claude/skills.`);
    allSkillsSynced = false;
  }
}
if (allSkillsSynced) {
  ok(`All ${SKILLS.length} design skills synced across .agents/skills and .claude/skills.`);
}

// 3. Check local `tastelab` CLI binary availability (non-fatal)
const probe = spawnSync("tastelab", ["--version"], { encoding: "utf8" });
if (probe.status === 0) {
  const version = (probe.stdout || probe.stderr).trim();
  ok(`Local TasteLab CLI available on PATH (${version || "installed"}).`);
  console.log("\nQuick Start:");
  console.log("  npm run tastelab:serve             # Persistent HTTP MCP + UI at http://127.0.0.1:4179");
  console.log("  claude mcp add --transport stdio tastelab -- tastelab mcp");
  console.log("  codex mcp add tastelab -- tastelab mcp\n");
} else {
  warn("`tastelab` CLI binary is not installed on PATH in this environment.");
  console.log("\nTo install TasteLab locally (macOS / Linux):");
  console.log("  curl -fsSL https://raw.githubusercontent.com/PostHog/tastelab/main/install.sh | sh");
  console.log("\nThen connect your preferred MCP client globally:");
  console.log("  Claude Code:  claude mcp add --transport stdio tastelab -- tastelab mcp");
  console.log("  Codex:        codex mcp add tastelab -- tastelab mcp");
  console.log("  HTTP Daemon:  npm run tastelab:serve   (MCP endpoint: http://127.0.0.1:4179/mcp)\n");
}

if (failed) {
  console.error("TasteLab repo configuration check failed.\n");
  process.exit(1);
}

console.log("TasteLab repository configuration is healthy.\n");
