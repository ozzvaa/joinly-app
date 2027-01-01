import { it } from "vitest";

export function demo() {
  const unused = 1;
  try {
    JSON.parse("x");
  } catch {
    // ignoriraj
  }
  return 1;
  console.log("nedosegljivo");
}

export function todo() {
  throw new Error("Not implemented");
}

it.skip("preskočen test", () => {});