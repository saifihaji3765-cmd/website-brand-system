#!/usr/bin/env node
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import {
  closeSync,
  constants,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const MAGIC = Buffer.from("WBBKUP01", "ascii");
const FORMAT = "website-brand-encrypted-backup";
const VERSION = 1;
const ALGORITHM = "aes-256-gcm";
const KEY_BYTES = 32;
const IV_BYTES = 12;
const TAG_BYTES = 16;
const HEADER_LIMIT = 16 * 1024;
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function fail(message) {
  console.error(`encrypted-backup: ${message}`);
  process.exit(1);
}

function sha256(data) {
  return createHash("sha256").update(data).digest("hex");
}

function assertOutsideRepository(target, label) {
  const resolved = resolve(target);
  const rel = relative(REPO_ROOT, resolved);
  if (rel === "" || (!rel.startsWith("..") && !isAbsolute(rel))) {
    fail(`${label} must be outside the repository: ${resolved}`);
  }
  return resolved;
}

function assertOutputAvailable(outputPath) {
  const resolved = assertOutsideRepository(outputPath, "output file");
  if (existsSync(resolved)) {
    fail(`output file already exists: ${resolved}`);
  }
  mkdirSync(dirname(resolved), { recursive: true });
  return resolved;
}

function writeAtomically(outputPath, data, mode) {
  const temporaryPath = `${outputPath}.tmp-${process.pid}-${randomBytes(6).toString("hex")}`;
  writeFileSync(temporaryPath, data, { flag: "wx", mode });
  try {
    renameSync(temporaryPath, outputPath);
  } catch (error) {
    rmSync(temporaryPath, { force: true });
    throw error;
  }
}

function readKey(keyPath) {
  const resolved = assertOutsideRepository(keyPath, "key file");
  let stats;
  try {
    stats = lstatSync(resolved);
  } catch {
    fail(`key file not found: ${resolved}`);
  }
  if (!stats.isFile() || stats.isSymbolicLink()) {
    fail(`key file must be a regular, non-symlink file: ${resolved}`);
  }
  if (stats.size !== KEY_BYTES) {
    fail(`key file must be exactly ${KEY_BYTES} bytes: ${resolved}`);
  }
  if ((stats.mode & 0o077) !== 0) {
    fail("key file permissions must not allow group or other access (chmod 600)");
  }
  const key = readFileSync(resolved);
  if (key.length !== KEY_BYTES) {
    fail("key file size changed while reading");
  }
  return key;
}

function createKey(keyPath) {
  const resolved = assertOutsideRepository(keyPath, "key file");
  if (existsSync(resolved)) {
    fail(`key file already exists: ${resolved}`);
  }
  mkdirSync(dirname(resolved), { recursive: true });
  const key = randomBytes(KEY_BYTES);
  const descriptor = openSync(
    resolved,
    constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY,
    0o600,
  );
  try {
    writeFileSync(descriptor, key);
  } finally {
    closeSync(descriptor);
  }
  console.log(
    JSON.stringify(
      {
        keyFile: resolved,
        bytes: KEY_BYTES,
        permissions: "0600",
        fingerprint: sha256(key).slice(0, 16),
      },
      null,
      2,
    ),
  );
}

function encrypt(keyPath, inputPath, outputPath) {
  const key = readKey(keyPath);
  const input = readFileSync(inputPath);
  if (input.length === 0) {
    fail(`refusing to encrypt an empty file: ${inputPath}`);
  }

  const iv = randomBytes(IV_BYTES);
  const header = {
    format: FORMAT,
    version: VERSION,
    algorithm: ALGORITHM,
    iv: iv.toString("base64"),
    sourceName: basename(inputPath),
    sourceBytes: input.length,
    sourceSha256: sha256(input),
    createdAt: new Date().toISOString(),
  };
  const headerBytes = Buffer.from(JSON.stringify(header), "utf8");
  if (headerBytes.length > HEADER_LIMIT) {
    fail("encrypted header is too large");
  }

  const cipher = createCipheriv(ALGORITHM, key, iv);
  cipher.setAAD(headerBytes);
  const ciphertext = Buffer.concat([cipher.update(input), cipher.final(), cipher.getAuthTag()]);
  const headerLength = Buffer.alloc(4);
  headerLength.writeUInt32BE(headerBytes.length, 0);
  const payload = Buffer.concat([MAGIC, headerLength, headerBytes, ciphertext]);

  const resolvedOutput = assertOutputAvailable(outputPath);
  writeAtomically(resolvedOutput, payload, 0o600);
  const encryptedSha256 = sha256(payload);
  writeFileSync(`${resolvedOutput}.sha256`, `${encryptedSha256}  ${basename(resolvedOutput)}\n`, {
    mode: 0o644,
  });

  console.log(
    JSON.stringify(
      {
        input: resolve(inputPath),
        output: resolvedOutput,
        algorithm: ALGORITHM,
        sourceBytes: input.length,
        sourceSha256: header.sourceSha256,
        encryptedSha256,
        encryptedBytes: payload.length,
        createdAt: header.createdAt,
      },
      null,
      2,
    ),
  );
}

function restore(keyPath, inputPath, outputPath) {
  const key = readKey(keyPath);
  const payload = readFileSync(inputPath);
  const minimumLength = MAGIC.length + 4 + TAG_BYTES;
  if (payload.length < minimumLength || !payload.subarray(0, MAGIC.length).equals(MAGIC)) {
    fail("encrypted file has an invalid header");
  }

  const headerLength = payload.readUInt32BE(MAGIC.length);
  if (headerLength === 0 || headerLength > HEADER_LIMIT) {
    fail("encrypted file has an invalid header length");
  }
  const headerStart = MAGIC.length + 4;
  const headerEnd = headerStart + headerLength;
  if (headerEnd + TAG_BYTES > payload.length) {
    fail("encrypted file is truncated");
  }

  const headerBytes = payload.subarray(headerStart, headerEnd);
  const ciphertext = payload.subarray(headerEnd);
  let header;
  try {
    header = JSON.parse(headerBytes.toString("utf8"));
  } catch {
    fail("encrypted header is not valid JSON");
  }
  if (
    header.format !== FORMAT ||
    header.version !== VERSION ||
    header.algorithm !== ALGORITHM ||
    typeof header.iv !== "string" ||
    typeof header.sourceSha256 !== "string" ||
    !/^[a-f0-9]{64}$/.test(header.sourceSha256) ||
    !Number.isSafeInteger(header.sourceBytes) ||
    header.sourceBytes < 0
  ) {
    fail("encrypted header is unsupported or invalid");
  }

  const iv = Buffer.from(header.iv, "base64");
  if (iv.length !== IV_BYTES) {
    fail("encrypted header has an invalid IV");
  }

  const tag = ciphertext.subarray(-TAG_BYTES);
  const encryptedBody = ciphertext.subarray(0, -TAG_BYTES);
  let plaintext;
  try {
    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAAD(headerBytes);
    decipher.setAuthTag(tag);
    plaintext = Buffer.concat([decipher.update(encryptedBody), decipher.final()]);
  } catch {
    fail("authentication failed: wrong key or modified encrypted file");
  }

  if (plaintext.length !== header.sourceBytes || sha256(plaintext) !== header.sourceSha256) {
    fail("decrypted content failed the source integrity check");
  }

  const resolvedOutput = assertOutputAvailable(outputPath);
  writeAtomically(resolvedOutput, plaintext, 0o600);
  console.log(
    JSON.stringify(
      {
        input: resolve(inputPath),
        output: resolvedOutput,
        algorithm: ALGORITHM,
        sourceBytes: plaintext.length,
        sourceSha256: header.sourceSha256,
        createdAt: header.createdAt,
      },
      null,
      2,
    ),
  );
}

function usage() {
  console.error(`usage:
  node scripts/encrypted-backup.mjs keygen <key-file>
  node scripts/encrypted-backup.mjs encrypt <key-file> <input-file> <output-file>
  node scripts/encrypted-backup.mjs restore <key-file> <input-file> <output-file>

Key files must be 32 bytes, mode 0600 and outside the repository.`);
  process.exit(2);
}

const [command, ...args] = process.argv.slice(2);
try {
  if (command === "keygen" && args.length === 1) {
    createKey(args[0]);
  } else if (command === "encrypt" && args.length === 3) {
    encrypt(args[0], args[1], args[2]);
  } else if (command === "restore" && args.length === 3) {
    restore(args[0], args[1], args[2]);
  } else {
    usage();
  }
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}
