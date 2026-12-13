import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { copyFile, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const manifest = new URL("public/latest.json", import.meta.url);
const downloadDir = new URL("public/download/", import.meta.url);
const output = new URL("Scrapworks.apk", downloadDir);
const repository = "markfromdnepr/scrapworks-downloads";

function releaseUrl(version) {
  return `https://github.com/${repository}/releases/download/v${version}/Scrapworks-${version}.apk`;
}

async function describe(path) {
  const hash = createHash("sha256");
  let bytes = 0;
  for await (const chunk of createReadStream(path)) {
    hash.update(chunk);
    bytes += chunk.length;
  }
  return { sha256: hash.digest("hex"), size_bytes: bytes };
}

function validate(release) {
  if (!/^\d+\.\d+\.\d+$/.test(release.version)
      || !Number.isSafeInteger(release.version_code) || release.version_code < 1
      || release.apk_url !== releaseUrl(release.version)
      || !/^[a-f0-9]{64}$/.test(release.sha256)
      || !Number.isSafeInteger(release.size_bytes) || release.size_bytes < 1) {
    throw new Error("Invalid release metadata. Run release.mjs prepare with the signed APK.");
  }
}

async function prepare(version, code, signedApk) {
  const release = {
    version,
    version_code: Number(code),
    apk_url: releaseUrl(version),
    ...await describe(signedApk)
  };
  validate(release);
  await writeFile(manifest, JSON.stringify(release, null, 2) + "\n");
  console.log(`Prepared v${version} metadata (${release.size_bytes} bytes).`);
}

async function build(localApk) {
  const release = JSON.parse(await readFile(manifest, "utf8"));
  validate(release);
  await mkdir(downloadDir, { recursive: true });
  const pending = new URL(`Scrapworks-${process.pid}.tmp`, downloadDir);
  try {
    if (localApk) {
      await copyFile(localApk, pending);
    } else {
      const response = await fetch(release.apk_url, { signal: AbortSignal.timeout(180_000) });
      if (!response.ok) throw new Error(`GitHub release returned HTTP ${response.status}`);
      await pipeline(Readable.fromWeb(response.body), createWriteStream(pending));
    }
    const actual = await describe(pending);
    if (actual.size_bytes !== release.size_bytes || actual.sha256 !== release.sha256) {
      throw new Error("Downloaded APK fails size or SHA-256 verification.");
    }
    await rename(pending, output);
    console.log(`Verified v${release.version}: ${actual.size_bytes} bytes, ${actual.sha256}`);
  } finally {
    await rm(pending, { force: true });
  }
}

const [command, ...args] = process.argv.slice(2);
switch (command) {
  case "prepare":
    if (args.length !== 3) throw new Error("Usage: node release.mjs prepare VERSION VERSION_CODE APK");
    await prepare(...args);
    break;
  case "build":
    if (args.length > 1) throw new Error("Usage: node release.mjs build [LOCAL_APK]");
    await build(args[0]);
    break;
  default:
    throw new Error("Use prepare or build.");
}
