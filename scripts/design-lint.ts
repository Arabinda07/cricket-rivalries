import fs from "node:fs";
import path from "node:path";

interface LintIssue {
  rule: string;
  file: string;
  line: number;
  message: string;
  fix: string;
}

const ROOT = process.cwd();
const TOKENS_FILE = path.join(ROOT, "design-tokens.css");
const DESIGN_MD_FILE = path.join(ROOT, "DESIGN.md");
const TASTELAB_CONFIG_FILE = path.join(ROOT, ".tastelab", "tastelab.toml");
const SRC_DIR = path.join(ROOT, "src");
const SKILLS = [
  "tastelab-calibration",
  "design-system",
  "design-polish",
  "design-lock-in",
] as const;

const HEX_COLOR_RE = /#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g;
const FUNC_COLOR_RE = /\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\s*\(/gi;
const RAW_UNIT_RE = /\b\d+(?:\.\d+)?(?:px|rem|em|vw|vh|dvh|ch|ms)\b|cubic-bezier\s*\(/gi;
const CSS_VAR_DEF_RE = /(--[a-z][a-z0-9-]*)\s*:/g;
const CSS_VAR_USE_RE = /var\(\s*(--[a-z][a-z0-9-]*)/g;
const RAW_TW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke|accent|from|via|to)-(?:(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|100|200|300|400|500|600|700|800|900|950)|white|black)\b/g;
const RAW_FONT_LITERAL_RE =
  /(?:Barlow Condensed|DM Sans|IBM Plex Sans|JetBrains Mono)/g;
const BANNED_PATTERN_RE = /\b(?:border-l-4|animate-pulse)\b/g;

function relPath(abs: string): string {
  return path.relative(ROOT, abs).split(path.sep).join("/");
}

function collectFiles(dir: string, exts: Set<string>, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, exts, out);
    } else if (exts.has(path.extname(entry.name))) {
      out.push(full);
    }
  }
  return out;
}

/**
 * Replaces comments with same-length spaces while preserving line numbers so
 * documentation comments and URLs (https://...) never cause false positives.
 */
function stripCommentsPreserveLines(src: string): string {
  // Strip /* ... */ block comments while preserving newlines
  let cleaned = src.replace(/\/\*[\s\S]*?\*\//g, (match) =>
    match.replace(/[^\n]/g, " ")
  );
  // Strip // line comments only when preceded by start-of-line or whitespace (not "http://")
  cleaned = cleaned.replace(/(^|[ \t])\/\/[^\n]*/gm, (_m, lead: string) => lead);
  return cleaned;
}

/**
 * Strips `# ...` TOML comments outside quoted strings while preserving line numbers
 * so raw hex colors inside quoted values (e.g. `"#0b0e13"`) are still caught.
 */
function stripTomlCommentsPreserveLines(toml: string): string {
  return toml
    .split("\n")
    .map((line) => {
      let inDouble = false;
      let inSingle = false;
      let escaped = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (inDouble) {
          if (escaped) {
            escaped = false;
          } else if (ch === "\\") {
            escaped = true;
          } else if (ch === '"') {
            inDouble = false;
          }
        } else if (inSingle) {
          if (ch === "'") inSingle = false;
        } else if (ch === '"') {
          inDouble = true;
        } else if (ch === "'") {
          inSingle = true;
        } else if (ch === "#") {
          return line.slice(0, i);
        }
      }
      return line;
    })
    .join("\n");
}

function lineNumberAt(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

function collectDeclaredTokens(tokensCss: string, indexCss: string): Set<string> {
  const declared = new Set<string>();
  const combined = `${stripCommentsPreserveLines(tokensCss)}\n${stripCommentsPreserveLines(indexCss)}`;
  for (const match of combined.matchAll(CSS_VAR_DEF_RE)) {
    declared.add(match[1]);
  }
  return declared;
}

function runDesignLint(): LintIssue[] {
  const issues: LintIssue[] = [];

  // 0. Ensure design-tokens.css exists
  if (!fs.existsSync(TOKENS_FILE)) {
    issues.push({
      rule: "missing-tokens-file",
      file: "design-tokens.css",
      line: 1,
      message: "Single-source token file `design-tokens.css` is missing at repository root.",
      fix: "Create `design-tokens.css` declaring all CSS custom properties.",
    });
    return issues;
  }

  const tokensContent = fs.readFileSync(TOKENS_FILE, "utf8");
  const indexCssPath = path.join(SRC_DIR, "index.css");
  const indexCssContent = fs.existsSync(indexCssPath)
    ? fs.readFileSync(indexCssPath, "utf8")
    : "";
  const declaredTokens = collectDeclaredTokens(tokensContent, indexCssContent);

  // 1. DESIGN.md must exist, reference design-tokens.css, and hold ZERO raw values
  if (!fs.existsSync(DESIGN_MD_FILE)) {
    issues.push({
      rule: "no-values-in-design-md",
      file: "DESIGN.md",
      line: 1,
      message: "`DESIGN.md` is missing at repository root.",
      fix: "Create `DESIGN.md` documenting token intent and pointing to `design-tokens.css`.",
    });
  } else {
    const designMd = fs.readFileSync(DESIGN_MD_FILE, "utf8");
    if (!designMd.includes("design-tokens.css")) {
      issues.push({
        rule: "no-values-in-design-md",
        file: "DESIGN.md",
        line: 1,
        message: "`DESIGN.md` must explicitly point agents to `design-tokens.css` as the single source of truth.",
        fix: "Add a reference to `design-tokens.css` near the top of `DESIGN.md`.",
      });
    }

    for (const m of designMd.matchAll(HEX_COLOR_RE)) {
      issues.push({
        rule: "no-values-in-design-md",
        file: "DESIGN.md",
        line: lineNumberAt(designMd, m.index ?? 0),
        message: `Raw hex color \`${m[0]}\` found in DESIGN.md.`,
        fix: "Remove raw values from DESIGN.md; keep all values exclusively in `design-tokens.css`.",
      });
    }

    for (const m of designMd.matchAll(FUNC_COLOR_RE)) {
      issues.push({
        rule: "no-values-in-design-md",
        file: "DESIGN.md",
        line: lineNumberAt(designMd, m.index ?? 0),
        message: `Raw functional color \`${m[0]})\` found in DESIGN.md.`,
        fix: "Remove raw values from DESIGN.md; describe token intent and point to `design-tokens.css`.",
      });
    }

    for (const m of designMd.matchAll(RAW_UNIT_RE)) {
      issues.push({
        rule: "no-values-in-design-md",
        file: "DESIGN.md",
        line: lineNumberAt(designMd, m.index ?? 0),
        message: `Raw style value \`${m[0]}\` found in DESIGN.md.`,
        fix: "Describe semantic scale/token names instead of concrete values in DESIGN.md.",
      });
    }
  }

  // 2. Scan all src/**/*.{ts,tsx,css} for raw colors, undefined tokens, and off-system styles
  const srcFiles = collectFiles(SRC_DIR, new Set([".ts", ".tsx", ".css"]));
  for (const absFile of srcFiles) {
    const rel = relPath(absFile);
    const raw = fs.readFileSync(absFile, "utf8");
    const cleaned = stripCommentsPreserveLines(raw);

    // 2a. no-raw-colors
    for (const m of cleaned.matchAll(HEX_COLOR_RE)) {
      issues.push({
        rule: "no-raw-colors",
        file: rel,
        line: lineNumberAt(cleaned, m.index ?? 0),
        message: `Raw hex color \`${m[0]}\` is forbidden outside \`design-tokens.css\`.`,
        fix: "Use a `var(--token)` custom property (or the runtime token resolver for Canvas 2D).",
      });
    }

    for (const m of cleaned.matchAll(FUNC_COLOR_RE)) {
      issues.push({
        rule: "no-raw-colors",
        file: rel,
        line: lineNumberAt(cleaned, m.index ?? 0),
        message: `Raw color function \`${m[0]})\` is forbidden outside \`design-tokens.css\`.`,
        fix: "Move the value into `design-tokens.css` and reference it via `var(--token)`.",
      });
    }

    // 2b. no-undefined-tokens
    for (const m of cleaned.matchAll(CSS_VAR_USE_RE)) {
      const tokenName = m[1];
      if (!declaredTokens.has(tokenName)) {
        issues.push({
          rule: "no-undefined-tokens",
          file: rel,
          line: lineNumberAt(cleaned, m.index ?? 0),
          message: `CSS token \`${tokenName}\` is referenced but not declared in \`design-tokens.css\`.`,
          fix: `Declare \`${tokenName}\` in \`design-tokens.css\` or fix the token typo.`,
        });
      }
    }

    // 2c. no-off-system-utilities (Tailwind palette bypasses, raw font strings, banned anti-patterns)
    for (const m of cleaned.matchAll(RAW_TW_PALETTE_RE)) {
      issues.push({
        rule: "no-off-system-utilities",
        file: rel,
        line: lineNumberAt(cleaned, m.index ?? 0),
        message: `Raw Tailwind palette class \`${m[0]}\` bypasses semantic design tokens.`,
        fix: "Use a semantic token class such as `bg-[var(--card)]` or `text-[var(--foreground)]`.",
      });
    }

    for (const m of cleaned.matchAll(RAW_FONT_LITERAL_RE)) {
      issues.push({
        rule: "no-off-system-utilities",
        file: rel,
        line: lineNumberAt(cleaned, m.index ?? 0),
        message: `Hardcoded font family \`${m[0]}\` found outside \`design-tokens.css\`.`,
        fix: "Reference `var(--font-display)`, `var(--font-sans)`, or `var(--font-mono)` instead.",
      });
    }

    for (const m of cleaned.matchAll(BANNED_PATTERN_RE)) {
      issues.push({
        rule: "no-off-system-utilities",
        file: rel,
        line: lineNumberAt(cleaned, m.index ?? 0),
        message: `Banned broadsheet anti-pattern \`${m[0]}\` detected.`,
        fix: "Use hairline borders (`border-[var(--border)]`) or `.loading-shimmer` instead.",
      });
    }

    if (rel.endsWith(".css")) {
      const SELF_CYCLE_RE = /(--[a-z][a-z0-9-]*)\s*:\s*var\(\s*\1\s*\)/g;
      for (const m of cleaned.matchAll(SELF_CYCLE_RE)) {
        issues.push({
          rule: "no-cyclic-tokens",
          file: rel,
          line: lineNumberAt(cleaned, m.index ?? 0),
          message: `Self-referencing CSS variable \`${m[0]}\` creates an invalid cycle.`,
          fix: "Declare the raw value once in `design-tokens.css` without re-aliasing the same name to itself in `@theme inline`.",
        });
      }
    }
  }

  // 3. skills-contract-sync: Verify custom skills exist in both .agents/skills and .claude/skills
  for (const skill of SKILLS) {
    const agentsPath = path.join(ROOT, ".agents", "skills", skill, "SKILL.md");
    const claudePath = path.join(ROOT, ".claude", "skills", skill, "SKILL.md");

    const hasAgents = fs.existsSync(agentsPath);
    const hasClaude = fs.existsSync(claudePath);

    if (!hasAgents) {
      issues.push({
        rule: "skills-contract-sync",
        file: relPath(agentsPath),
        line: 1,
        message: `Missing required design skill \`${skill}\` in \`.agents/skills\`.`,
        fix: `Create \`.agents/skills/${skill}/SKILL.md\` synced with \`.claude/skills/${skill}/SKILL.md\`.`,
      });
    }
    if (!hasClaude) {
      issues.push({
        rule: "skills-contract-sync",
        file: relPath(claudePath),
        line: 1,
        message: `Missing required design skill \`${skill}\` in \`.claude/skills\`.`,
        fix: `Create \`.claude/skills/${skill}/SKILL.md\` synced with \`.agents/skills/${skill}/SKILL.md\`.`,
      });
    }

    if (hasAgents && hasClaude) {
      const agentsBody = fs.readFileSync(agentsPath, "utf8");
      const claudeBody = fs.readFileSync(claudePath, "utf8");
      if (agentsBody !== claudeBody) {
        issues.push({
          rule: "skills-contract-sync",
          file: relPath(claudePath),
          line: 1,
          message: `Design skill \`${skill}\` drifted between \`.agents/skills\` and \`.claude/skills\`.`,
          fix: "Keep both copies byte-identical.",
        });
      }
      if (!agentsBody.includes("DESIGN.md") || !agentsBody.includes("design-tokens.css")) {
        issues.push({
          rule: "skills-contract-sync",
          file: relPath(agentsPath),
          line: 1,
          message: `Design skill \`${skill}\` must reference both \`DESIGN.md\` and \`design-tokens.css\`.`,
          fix: "Prompt agents to read `DESIGN.md` for intent and `design-tokens.css` for values.",
        });
      }
    }
  }

  // 4. tastelab-config-sync: Ensure .tastelab/tastelab.toml uses design-tokens.css without duplicating raw values
  if (!fs.existsSync(TASTELAB_CONFIG_FILE)) {
    issues.push({
      rule: "tastelab-config-sync",
      file: ".tastelab/tastelab.toml",
      line: 1,
      message: "TasteLab project styling config `.tastelab/tastelab.toml` is missing.",
      fix: "Create `.tastelab/tastelab.toml` with `css_files = [\"design-tokens.css\"]` and the app's `font_urls`.",
    });
  } else {
    const rawToml = fs.readFileSync(TASTELAB_CONFIG_FILE, "utf8");
    const cleanedToml = stripTomlCommentsPreserveLines(rawToml);

    if (!declaredTokens.has("--radius")) {
      issues.push({
        rule: "tastelab-config-sync",
        file: "design-tokens.css",
        line: 1,
        message: "TasteLab sketch iframes expect `--radius`, which is not declared in `design-tokens.css`.",
        fix: "Declare `--radius` in `design-tokens.css` aligned with `--radius-md`.",
      });
    }

    const cssFilesMatch = cleanedToml.match(/css_files\s*=\s*\[([\s\S]*?)\]/);
    if (!cssFilesMatch) {
      issues.push({
        rule: "tastelab-config-sync",
        file: ".tastelab/tastelab.toml",
        line: 1,
        message: "`.tastelab/tastelab.toml` must declare `css_files` loading `design-tokens.css`.",
        fix: "Add `css_files = [\"design-tokens.css\"]` to `.tastelab/tastelab.toml`.",
      });
    } else {
      const entries = [...cssFilesMatch[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1]);
      if (!entries.includes("design-tokens.css")) {
        issues.push({
          rule: "tastelab-config-sync",
          file: ".tastelab/tastelab.toml",
          line: lineNumberAt(cleanedToml, cssFilesMatch.index ?? 0),
          message: "`css_files` in `.tastelab/tastelab.toml` does not include `design-tokens.css`.",
          fix: "Include `\"design-tokens.css\"` in `css_files` so TasteLab iframes share the single source of truth.",
        });
      }
      for (const entry of entries) {
        if (path.isAbsolute(entry) || entry.split(/[\\/]/).includes("..")) {
          issues.push({
            rule: "tastelab-config-sync",
            file: ".tastelab/tastelab.toml",
            line: lineNumberAt(cleanedToml, cssFilesMatch.index ?? 0),
            message: `Invalid \`css_files\` path \`${entry}\` escapes repository root.`,
            fix: "Use a relative path strictly inside the repository root.",
          });
        } else if (!fs.existsSync(path.join(ROOT, entry))) {
          issues.push({
            rule: "tastelab-config-sync",
            file: ".tastelab/tastelab.toml",
            line: lineNumberAt(cleanedToml, cssFilesMatch.index ?? 0),
            message: `\`css_files\` entry \`${entry}\` does not exist on disk.`,
            fix: "Point `css_files` to an existing CSS file in the repository.",
          });
        }
      }
    }

    const tokensTableMatch = cleanedToml.match(/^\s*\[tokens(?:\.(?:light|dark))?\]/m);
    if (tokensTableMatch) {
      issues.push({
        rule: "tastelab-config-sync",
        file: ".tastelab/tastelab.toml",
        line: lineNumberAt(cleanedToml, tokensTableMatch.index ?? 0),
        message: `Inline \`${tokensTableMatch[0].trim()}\` table duplicates tokens outside \`design-tokens.css\`.`,
        fix: "Remove `[tokens.*]` from `.tastelab/tastelab.toml` and rely on `css_files = [\"design-tokens.css\"]`.",
      });
    }

    for (const m of cleanedToml.matchAll(HEX_COLOR_RE)) {
      issues.push({
        rule: "tastelab-config-sync",
        file: ".tastelab/tastelab.toml",
        line: lineNumberAt(cleanedToml, m.index ?? 0),
        message: `Raw hex color \`${m[0]}\` found in `.concat("`.tastelab/tastelab.toml`."),
        fix: "Keep all color values exclusively in `design-tokens.css`.",
      });
    }

    for (const m of cleanedToml.matchAll(FUNC_COLOR_RE)) {
      issues.push({
        rule: "tastelab-config-sync",
        file: ".tastelab/tastelab.toml",
        line: lineNumberAt(cleanedToml, m.index ?? 0),
        message: `Raw color function \`${m[0]})\` found in \`.tastelab/tastelab.toml\`.`,
        fix: "Keep all color values exclusively in `design-tokens.css`.",
      });
    }
  }

  return issues;
}

const issues = runDesignLint();

if (issues.length === 0) {
  console.log("[design-lint] All design-system checks passed (0 violations).");
  process.exit(0);
}

console.error(`[design-lint] Found ${issues.length} design violation(s):\n`);
for (const issue of issues) {
  console.error(`  ${issue.file}:${issue.line}  [${issue.rule}]`);
  console.error(`    ${issue.message}`);
  console.error(`    Fix: ${issue.fix}\n`);
}
process.exit(1);
