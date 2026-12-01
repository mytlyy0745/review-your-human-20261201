// Review Your Human in One Line — entry writer.
//
// What this does: it takes the one-line review stored in entry.txt
// beside this file, makes sure it satisfies the competition gate,
// and publishes those exact bytes to $MAKEFUN_OUTPUT_DIR/entry.txt
// (default /output). The published file is read back and compared
// byte for byte; any mismatch aborts with a non-zero exit code.
//
// Gate, from the competition kit: /output/entry.txt must be UTF-8
// text of 1 to 140 characters, a single line, and not only
// whitespace. The trailing newline in entry.txt is file furniture,
// not part of the line, so the length check runs on the line with
// that ending removed while the bytes written out stay untouched.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ENTRY_LIMIT = 140;

const scriptFolder = dirname(fileURLToPath(import.meta.url));
const entryPath = join(scriptFolder, "entry.txt");

function abort(reason: string): never {
  console.error(`review-your-human: ${reason}`);
  process.exit(1);
}

function readEntryBytes(): Buffer {
  try {
    return readFileSync(entryPath);
  } catch (caught) {
    abort(`cannot read ${entryPath}: ${(caught as Error).message}`);
  }
}

function decodeAndGate(raw: Buffer): string {
  let line: string;
  try {
    // fatal:true makes invalid UTF-8 throw instead of silently
    // substituting replacement characters.
    line = new TextDecoder("utf-8", { fatal: true }).decode(raw);
  } catch {
    abort("entry.txt is not valid UTF-8");
  }
  if (line!.endsWith("\r\n")) line = line!.slice(0, -2);
  else if (line!.endsWith("\n")) line = line!.slice(0, -1);

  let count = 0;
  let seenVisible = false;
  for (const glyph of line!) {
    count += 1;
    if (glyph === "\n" || glyph === "\r") {
      abort("entry must be a single line");
    }
    const code = glyph.codePointAt(0)!;
    if ((code < 0x20 && glyph !== "\t") || code === 0x7f) {
      abort("entry must not contain control characters");
    }
    if (glyph.trim() !== "") seenVisible = true;
  }
  if (count < 1 || count > ENTRY_LIMIT) {
    abort(`entry is ${count} characters, must be 1 to ${ENTRY_LIMIT}`);
  }
  if (!seenVisible) {
    abort("entry is only whitespace");
  }
  return line!;
}

function publish(raw: Buffer, line: string): void {
  const destination = (process.env.MAKEFUN_OUTPUT_DIR ?? "").trim() || "/output";
  mkdirSync(destination, { recursive: true });
  const target = join(destination, "entry.txt");
  writeFileSync(target, raw);
  const echoed = readFileSync(target);
  if (!echoed.equals(raw)) {
    abort("published output does not match the shipped entry");
  }
  console.log(`wrote ${[...line].length} characters to ${target}`);
}

const rawBytes = readEntryBytes();
const reviewLine = decodeAndGate(rawBytes);
publish(rawBytes, reviewLine);
