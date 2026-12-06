import fs from "fs";
import path from "path";
import dotenv from "dotenv";

// Okoljske spremenljivke se naložijo v tem vrstnem redu (prva vrednost zmaga):
//   1. spremenljivke procesa (npr. iz docker compose ali Vercela),
//   2. .env.<NODE_ENV> v korenu repozitorija (npr. .env.development),
//   3. .env v korenu repozitorija.
// NODE_ENV se lahko nastavi v procesu ali v datoteki .env.
const rootDir = path.resolve(__dirname, "../..");
const baseFile = path.join(rootDir, ".env");

const baseValues = fs.existsSync(baseFile) ? dotenv.parse(fs.readFileSync(baseFile)) : {};
export const appEnv = process.env.NODE_ENV ?? baseValues.NODE_ENV;

const files = [appEnv ? path.join(rootDir, `.env.${appEnv}`) : null, baseFile].filter(
  (file): file is string => file !== null && fs.existsSync(file),
);

if (files.length > 0) {
  dotenv.config({ path: files, quiet: true });
}
