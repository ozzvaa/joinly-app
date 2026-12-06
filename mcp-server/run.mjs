// Zaganjalnik za .mcp.json: poišče Python v mcp-server/.venv (Windows ali Linux/macOS) in zažene strežnik.
// Napisan je v Node.js, ker je Node v tem repozitoriju vedno nameščen, ukaz `python` pa ni zanesljiv:
// na Windows je pogosto alias v WindowsApps, ki ga Node (libuv) ne more zagnati, na macOS/Linux pa je lahko samo `python3`.
// stdin/stdout se podedujeta, kar je potrebno za transport stdio.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const candidates = [join(root, ".venv", "Scripts", "python.exe"), join(root, ".venv", "bin", "python")];
const python = candidates.find((path) => existsSync(path));

if (!python) {
  process.stderr.write(
    "Joinly MCP: virtualno okolje ni nameščeno. V mapi mcp-server poženite:\n" +
      '  python -m venv .venv  in  .venv/Scripts/pip install -e ".[dev]" (Linux/macOS: .venv/bin/pip)\n'
  );
  process.exit(1);
}

const child = spawn(python, ["-m", "joinly_mcp", ...process.argv.slice(2)], { cwd: root, stdio: "inherit" });

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}
child.on("error", (error) => {
  process.stderr.write(`Joinly MCP: zagon ${python} ni uspel: ${error.message}\n`);
  process.exit(1);
});
child.on("exit", (code) => process.exit(code ?? 1));
