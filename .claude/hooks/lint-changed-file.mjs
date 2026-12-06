// PostToolUse hook (Edit/Write): runs ESLint with --fix on the edited file.
// Only files in backend/ or frontend/ with a JS/TS extension are linted, using that
// project's own ESLint config. Remaining lint errors are reported back to the agent
// (exit code 2), so it fixes them before continuing.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const LINTED_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);
const PROJECTS = ["backend", "frontend"];

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const filePath = input.tool_input?.file_path ?? input.tool_response?.filePath;
if (!filePath || !LINTED_EXTENSIONS.has(path.extname(filePath))) process.exit(0);

const repoRoot = process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd();
const relative = path.relative(repoRoot, path.resolve(filePath));
const [project] = relative.split(path.sep);
if (!PROJECTS.includes(project) || relative.split(path.sep).includes("node_modules")) process.exit(0);

const projectDir = path.join(repoRoot, project);
const eslintBin = path.join(projectDir, "node_modules", "eslint", "bin", "eslint.js");
if (!existsSync(eslintBin)) {
  process.stderr.write(`ESLint ni nameščen v ${project}/ (zaženi npm ci); lint preskočen.\n`);
  process.exit(0);
}

const result = spawnSync(
  process.execPath,
  [eslintBin, "--fix", "--no-warn-ignored", path.relative(projectDir, path.resolve(filePath))],
  { cwd: projectDir, encoding: "utf8" },
);

if (result.status !== 0) {
  process.stderr.write(`ESLint je našel napake v ${relative}:\n${result.stdout}${result.stderr}`);
  process.exit(2);
}
