import { createHash } from "node:crypto";
import { inflateRawSync } from "node:zlib";
import type { TemplateManifest } from "../contracts/manifest.contract.js";

export interface ParsedLiteTemplateZip {
  readonly manifest: TemplateManifest;
  readonly css: string;
  readonly archiveSha256: string;
}

const MAX_ARCHIVE = 8 * 1024 * 1024;
const MAX_ENTRIES = 16;
const MAX_ENTRY = 1024 * 1024;
const MAX_TOTAL = 2 * 1024 * 1024;
const REQUIRED = new Set(["bee-template.json", "styles/template.css", "components/registry.json"]);
const UTF8 = new TextDecoder("utf-8", { fatal: true });

function crc32(data: Buffer): number {
  let value = 0xffffffff;
  for (const byte of data) {
    value ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
    }
  }
  return (value ^ 0xffffffff) >>> 0;
}

function safeEntryPath(value: string): { path: string; directory: boolean } {
  const directory = value.endsWith("/");
  const path = directory ? value.slice(0, -1) : value;
  if (!path || path.length > 240 || path.startsWith("/") || path.includes("\\")
    || /^[A-Za-z]:/.test(path) || /[\u0000-\u001f\u007f]/.test(path)) {
    throw new Error("Lite template ZIP contains an unsafe path");
  }
  const parts = path.split("/");
  if (parts.some(part => !part || part === "." || part === ".." || part.length > 100)) {
    throw new Error("Lite template ZIP contains an ambiguous or traversing path");
  }
  return { path: parts.join("/"), directory };
}

function readZipFiles(archive: Buffer): Map<string, Buffer> {
  if (!Buffer.isBuffer(archive) || archive.length < 22 || archive.length > MAX_ARCHIVE) {
    throw new Error("Lite template ZIP must be between 22 bytes and 8 MiB");
  }

  const minimum = Math.max(0, archive.length - 22 - 0xffff);
  let eocd = -1;
  for (let offset = archive.length - 22; offset >= minimum; offset -= 1) {
    if (archive.readUInt32LE(offset) === 0x06054b50) { eocd = offset; break; }
  }
  if (eocd < 0 || eocd + 22 > archive.length) throw new Error("Lite template ZIP directory is missing");

  const disk = archive.readUInt16LE(eocd + 4);
  const directoryDisk = archive.readUInt16LE(eocd + 6);
  const diskCount = archive.readUInt16LE(eocd + 8);
  const count = archive.readUInt16LE(eocd + 10);
  const directorySize = archive.readUInt32LE(eocd + 12);
  const directoryOffset = archive.readUInt32LE(eocd + 16);
  const commentLength = archive.readUInt16LE(eocd + 20);
  if (disk !== 0 || directoryDisk !== 0 || diskCount !== count || count < 1 || count > MAX_ENTRIES
    || directoryOffset + directorySize !== eocd || eocd + 22 + commentLength !== archive.length) {
    throw new Error("Lite template ZIP is multi-disk, ZIP64, empty or malformed");
  }

  const files = new Map<string, Buffer>();
  const seen = new Set<string>();
  const localRanges: Array<{ start: number; end: number }> = [];
  let cursor = directoryOffset;
  let totalSize = 0;

  for (let index = 0; index < count; index += 1) {
    if (cursor + 46 > directoryOffset + directorySize || archive.readUInt32LE(cursor) !== 0x02014b50) {
      throw new Error("Lite template ZIP central directory is malformed");
    }
    const madeBy = archive.readUInt16LE(cursor + 4);
    const flags = archive.readUInt16LE(cursor + 8);
    const method = archive.readUInt16LE(cursor + 10);
    const expectedCrc = archive.readUInt32LE(cursor + 16);
    const compressedSize = archive.readUInt32LE(cursor + 20);
    const uncompressedSize = archive.readUInt32LE(cursor + 24);
    const nameLength = archive.readUInt16LE(cursor + 28);
    const extraLength = archive.readUInt16LE(cursor + 30);
    const commentSize = archive.readUInt16LE(cursor + 32);
    const startDisk = archive.readUInt16LE(cursor + 34);
    const externalAttributes = archive.readUInt32LE(cursor + 38);
    const localOffset = archive.readUInt32LE(cursor + 42);
    const entryEnd = cursor + 46 + nameLength + extraLength + commentSize;
    if (entryEnd > directoryOffset + directorySize || nameLength === 0 || startDisk !== 0
      || (flags & ~0x0800) !== 0 || ![0, 8].includes(method)) {
      throw new Error("Lite template ZIP entry uses unsupported flags or compression");
    }

    let rawName: string;
    try { rawName = UTF8.decode(archive.subarray(cursor + 46, cursor + 46 + nameLength)); }
    catch { throw new Error("Lite template ZIP contains a non-UTF-8 path"); }
    const normalized = safeEntryPath(rawName);
    if (seen.has(normalized.path)) throw new Error("Lite template ZIP contains duplicate paths");
    seen.add(normalized.path);

    const extraStart = cursor + 46 + nameLength;
    for (let position = extraStart; position < extraStart + extraLength;) {
      if (position + 4 > extraStart + extraLength) throw new Error("Lite template ZIP extra field is malformed");
      const fieldId = archive.readUInt16LE(position);
      const fieldSize = archive.readUInt16LE(position + 2);
      if (position + 4 + fieldSize > extraStart + extraLength || fieldId === 0x0001) {
        throw new Error("Lite template ZIP64 or malformed extra fields are unsupported");
      }
      position += 4 + fieldSize;
    }

    const unixMode = madeBy >> 8 === 3 ? (externalAttributes >>> 16) & 0xf000 : 0;
    const expectedMode = normalized.directory ? 0x4000 : 0x8000;
    if (unixMode !== 0 && unixMode !== expectedMode) throw new Error("Lite template ZIP contains a link or special file");
    if (normalized.directory && (compressedSize !== 0 || uncompressedSize !== 0 || expectedCrc !== 0 || method !== 0)) {
      throw new Error("Lite template ZIP directory entries must be empty");
    }
    if (compressedSize > MAX_ARCHIVE || uncompressedSize > MAX_ENTRY) {
      throw new Error("Lite template ZIP entry exceeds its size limit");
    }
    totalSize += uncompressedSize;
    if (totalSize > MAX_TOTAL || (compressedSize === 0
      ? uncompressedSize > 0
      : uncompressedSize / compressedSize > 100)) {
      throw new Error("Lite template ZIP expansion limit exceeded");
    }

    if (localOffset + 30 > directoryOffset || archive.readUInt32LE(localOffset) !== 0x04034b50) {
      throw new Error("Lite template ZIP local header is invalid");
    }
    const localFlags = archive.readUInt16LE(localOffset + 6);
    const localMethod = archive.readUInt16LE(localOffset + 8);
    const localCrc = archive.readUInt32LE(localOffset + 14);
    const localCompressed = archive.readUInt32LE(localOffset + 18);
    const localUncompressed = archive.readUInt32LE(localOffset + 22);
    const localNameLength = archive.readUInt16LE(localOffset + 26);
    const localExtraLength = archive.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const dataEnd = dataStart + compressedSize;
    if (localFlags !== flags || localMethod !== method || localCrc !== expectedCrc
      || localCompressed !== compressedSize || localUncompressed !== uncompressedSize
      || localNameLength !== nameLength || dataEnd > directoryOffset
      || !archive.subarray(localOffset + 30, localOffset + 30 + localNameLength)
        .equals(archive.subarray(cursor + 46, cursor + 46 + nameLength))) {
      throw new Error("Lite template ZIP local and central headers differ");
    }
    if (localRanges.some(range => localOffset < range.end && dataEnd > range.start)) {
      throw new Error("Lite template ZIP entries overlap");
    }
    localRanges.push({ start: localOffset, end: dataEnd });

    const compressed = archive.subarray(dataStart, dataEnd);
    let content: Buffer;
    try {
      content = method === 0
        ? Buffer.from(compressed)
        : inflateRawSync(compressed, { maxOutputLength: MAX_ENTRY });
    } catch {
      throw new Error("Lite template ZIP entry could not be safely decompressed");
    }
    if (content.length !== uncompressedSize || crc32(content) !== expectedCrc) {
      throw new Error("Lite template ZIP entry failed its CRC/size check");
    }
    if (!normalized.directory) files.set(normalized.path, content);
    cursor = entryEnd;
  }

  if (cursor !== directoryOffset + directorySize || files.size !== REQUIRED.size
    || [...REQUIRED].some(path => !files.has(path))
    || [...files.keys()].some(path => !REQUIRED.has(path))) {
    throw new Error("Lite template ZIP must contain only manifest, stylesheet and component registry files");
  }
  return files;
}

/** Parses the initial data-only Lite package format. ZIPs never execute JavaScript. */
export function parseLiteTemplateZip(archive: Buffer): ParsedLiteTemplateZip {
  const files = readZipFiles(archive);
  let manifest: TemplateManifest;
  let definitions: unknown;
  let css: string;
  try {
    manifest = JSON.parse(UTF8.decode(files.get("bee-template.json")!)) as TemplateManifest;
    definitions = JSON.parse(UTF8.decode(files.get("components/registry.json")!));
    css = UTF8.decode(files.get("styles/template.css")!);
  } catch {
    throw new Error("Lite template ZIP contains invalid UTF-8 or JSON");
  }
  if (!Array.isArray(definitions)) throw new Error("Lite template ZIP component registry must be an array");
  if (definitions.length !== 0) {
    throw new Error("Lite template ZIP custom components are not supported by this runtime version");
  }
  if (!css.trim()) throw new Error("Lite template ZIP stylesheet is empty");
  return Object.freeze({
    manifest,
    css,
    archiveSha256: createHash("sha256").update(archive).digest("hex")
  });
}
