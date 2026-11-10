import { describe, expect, it } from "vitest";

import {
  ACCEPT,
  checkFile,
  fileTypeOf,
  formatBytes,
  isPending,
  processingErrorMessage,
} from "./documents";

describe("fileTypeOf", () => {
  it("recognizes supported extensions, case-insensitively", () => {
    expect(fileTypeOf("Contract.PDF")).toBe("pdf");
    expect(fileTypeOf("letter.docx")).toBe("docx");
    expect(fileTypeOf("notes.txt")).toBe("txt");
    expect(fileTypeOf("readme.markdown")).toBe("md");
  });

  it("rejects everything else", () => {
    expect(fileTypeOf("virus.exe")).toBeNull();
    expect(fileTypeOf("old.doc")).toBeNull();
    expect(fileTypeOf("noextension")).toBeNull();
    expect(fileTypeOf("archive.pdf.zip")).toBeNull();
  });
});

describe("checkFile (instant feedback before uploading)", () => {
  it("accepts a normal file", () => {
    expect(checkFile({ name: "a.pdf", size: 1000 })).toBeUndefined();
  });

  it("explains what's wrong", () => {
    expect(checkFile({ name: "a.exe", size: 10 })).toMatch(/Unsupported/);
    expect(checkFile({ name: "a.pdf", size: 0 })).toMatch(/empty/);
    expect(checkFile({ name: "a.pdf", size: 26 * 1024 * 1024 })).toMatch(
      /25 MB/,
    );
  });
});

describe("formatBytes", () => {
  it("uses readable units", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(12 * 1024 * 1024)).toBe("12 MB");
  });
});

it("ACCEPT lists every allowed extension for the file picker", () => {
  expect(ACCEPT.split(",")).toEqual([
    ".pdf",
    ".docx",
    ".txt",
    ".md",
    ".markdown",
  ]);
});

describe("processing statuses", () => {
  it("explains every backend failure code, with a safe fallback", () => {
    expect(processingErrorMessage("encrypted_pdf")).toMatch(/password/);
    expect(processingErrorMessage("needs_ocr")).toMatch(/scan/);
    expect(processingErrorMessage("something_new")).toMatch(/Try again/);
    expect(processingErrorMessage(null)).toMatch(/Try again/);
  });

  it("knows which statuses are still pending", () => {
    expect(isPending("uploaded")).toBe(true);
    expect(isPending("processing")).toBe(true);
    expect(isPending("ready")).toBe(false);
    expect(isPending("failed")).toBe(false);
  });
});
