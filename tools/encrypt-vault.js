/**
 * Build encrypted travel vault (data/vault.enc.js) from private-data/*.js
 * Uses AES-256-GCM with PBKDF2-SHA256 key derivation compatible with Web Crypto API.
 *
 * Usage:
 *   node tools/encrypt-vault.js <username> <password>
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const crypto = require("crypto");

const rootDir = path.resolve(__dirname, "..");
const privateDir = path.join(rootDir, "private-data");
const outFile = path.join(rootDir, "data", "vault.enc.js");

const username = (process.argv[2] || "").trim().toLowerCase();
const password = process.argv[3] || "";

if (!username || !password) {
  console.error("Usage: node tools/encrypt-vault.js <username> <password>");
  process.exit(1);
}

function loadJsGlobal(filePath, propName) {
  const code = fs.readFileSync(filePath, "utf8");
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox);
  if (!sandbox.window[propName]) {
    throw new Error(`Missing window.${propName} in ${filePath}`);
  }
  return sandbox.window[propName];
}

const tripsIndex = loadJsGlobal(path.join(privateDir, "trips.js"), "TRIPS_INDEX");
const tripsMap = {};

for (const meta of tripsIndex) {
  const baseName = path.basename(meta.dataFile);
  const fullPath = path.join(privateDir, baseName);
  tripsMap[meta.id] = loadJsGlobal(fullPath, "TRIP_DATA");
}

const payload = {
  version: 1,
  updatedAt: new Date().toISOString().slice(0, 10),
  tripsIndex,
  trips: tripsMap
};

const plaintext = Buffer.from(JSON.stringify(payload), "utf8");
const salt = crypto.randomBytes(16);
const iv = crypto.randomBytes(12);
const iterations = 150000;

// Derive key from normalized username + separator + password
const secretMaterial = `${username}:${password}`;
const key = crypto.pbkdf2Sync(secretMaterial, salt, iterations, 32, "sha256");

const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
const enc = Buffer.concat([cipher.update(plaintext), cipher.final()]);
const tag = cipher.getAuthTag();

// Web Crypto AES-GCM expects ciphertext || authTag (16 bytes)
const combined = Buffer.concat([enc, tag]);

const envelope = {
  v: 1,
  alg: "AES-256-GCM",
  kdf: "PBKDF2-SHA256",
  iter: iterations,
  salt: salt.toString("base64"),
  iv: iv.toString("base64"),
  ct: combined.toString("base64")
};

const outContent = `// Encrypted travel data vault (AES-256-GCM). Source plaintext stays local in private-data/ (gitignored).\nwindow.TRAVEL_VAULT = ${JSON.stringify(envelope, null, 2)};\n`;
fs.writeFileSync(outFile, outContent, "utf8");

// Self-verify round-trip decryption in Node
const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
decipher.setAuthTag(tag);
const dec = Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
const parsed = JSON.parse(dec);
console.log(`Encrypted ${parsed.tripsIndex.length} trip(s) -> data/vault.enc.js (${outContent.length} bytes), verified OK.`);
