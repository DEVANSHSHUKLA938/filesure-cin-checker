import type { ParsedIdentifier } from "./types";

export const MAX_BATCH_LINES = 15000;
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

const FORMULA_TRIGGERS = /^[=+\-@\t\r]/;

export function stripBomAndNormalizeNewlines(input: string): string {
  return input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
}

export function neutralizeSpreadsheetCell(value: string): string {
  const cleaned = stripBomAndNormalizeNewlines(value);
  const safeValue = FORMULA_TRIGGERS.test(cleaned) ? `'${cleaned}` : cleaned;
  const escaped = safeValue.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function validateBatchGuardrails(rawText: string): {
  ok: boolean;
  lineCount: number;
  byteLength: number;
  warning?: string;
  error?: string;
} {
  const normalized = stripBomAndNormalizeNewlines(rawText);
  const byteLength = new TextEncoder().encode(normalized).length;
  const lines = normalized.length === 0 ? [] : normalized.split("\n");
  const lineCount = lines.length;

  if (byteLength > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      lineCount,
      byteLength,
      error: `Input exceeds ${(MAX_UPLOAD_BYTES / (1024 * 1024)).toFixed(0)} MB client-side guardrail.`,
    };
  }

  if (lineCount > MAX_BATCH_LINES) {
    return {
      ok: false,
      lineCount,
      byteLength,
      error: `Batch exceeds ${MAX_BATCH_LINES.toLocaleString()} lines — split into smaller chunks to avoid browser freeze.`,
    };
  }

  if (lineCount >= 5000) {
    return {
      ok: true,
      lineCount,
      byteLength,
      warning: `Large batch (${lineCount.toLocaleString()} lines) — filtering and export may take a moment.`,
    };
  }

  return { ok: true, lineCount, byteLength };
}

function getFixConfidenceLabel(fix: ParsedIdentifier["suggestedFix"]): string {
  if (!fix || typeof fix !== "object") return "";
  if ("confidence" in fix) {
    const rawConfidence = (fix as { confidence?: unknown }).confidence;
    if (typeof rawConfidence === "number" && Number.isFinite(rawConfidence)) {
      return `${rawConfidence}%`;
    }
  }
  return "";
}

export function buildSafeCsvContent(items: ParsedIdentifier[]): string {
  const headers = [
    "line_number",
    "raw_input",
    "normalized",
    "is_valid",
    "entity_kind",
    "listing_status",
    "state_code",
    "state_name",
    "incorporation_year",
    "company_age",
    "company_type_code",
    "company_type_label",
    "nic_code",
    "industry_sector",
    "registration_number",
    "is_duplicate",
    "duplicate_of_line",
    "suggested_fix",
    "fix_confidence",
    "issues",
  ];

  const rows = items.map((item) => {
    const issueSummary = item.issues.map((i) => i.message).join(" | ");
    const fields = [
      String(item.lineNumber),
      item.rawInput,
      item.normalized,
      item.isValid ? "VALID" : "INVALID",
      item.entityKind,
      item.listingStatus,
      item.stateCode ?? "",
      item.stateName ?? "",
      item.incorporationYear !== null ? String(item.incorporationYear) : "",
      item.companyAge !== null ? String(item.companyAge) : "",
      item.companyTypeCode ?? "",
      item.companyTypeLabel ?? "",
      item.nicCode ?? "",
      item.industrySector ?? "",
      item.registrationNumber ?? "",
      item.isDuplicate ? "YES" : "NO",
      item.duplicateOfLine !== null ? String(item.duplicateOfLine) : "",
      item.suggestedFix?.value ?? "",
      getFixConfidenceLabel(item.suggestedFix),
      issueSummary,
    ];

    return fields.map(neutralizeSpreadsheetCell).join(",");
  });

  return `\uFEFF${[headers.map(neutralizeSpreadsheetCell).join(","), ...rows].join("\r\n")}`;
}