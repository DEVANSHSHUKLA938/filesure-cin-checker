import type { AuditFixRecord, ParsedIdentifier } from "./types";

export const MAX_BATCH_LINES = 15000;
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

const FORMULA_TRIGGERS = /^[=+\-@\t\r]/;

export interface AppliedFixOverride {
  value: string;
  reason: string;
  ruleId?: string;
  appliedAt?: string;
}

export interface AuditJsonExportPayload {
  schemaVersion: "1.0";
  exportedAt: string;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  normalizedCollisions: number;
  entries: Array<{
    lineNumber: number;
    rawInput: string;
    normalized: string;
    isValid: boolean;
    entityKind: ParsedIdentifier["entityKind"];
    collision: {
      isDuplicate: boolean;
      duplicateOfLine: number | null;
      normalizedCollision: boolean;
      canonicalKey: string;
    };
    auditTrail: {
      ruleId: string;
      beforeValue: string;
      afterValue: string;
      reason: string;
      actor: AuditFixRecord["actor"] | "user-applied" | "none";
      action: AuditFixRecord["action"] | "none";
      applied: "Yes" | "No" | "N/A";
      timestamp: string | null;
    };
    issues: string[];
  }>;
}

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

function resolveRowAuditState(
  item: ParsedIdentifier,
  appliedOverrides?: Record<number, AppliedFixOverride>
) {
  const override = appliedOverrides?.[item.lineNumber];
  const ruleId =
    override?.ruleId ??
    item.auditTrail?.ruleId ??
    item.suggestedFix?.ruleId ??
    "";
  const beforeValue = item.auditTrail?.beforeValue ?? item.rawInput;
  const afterValue =
    override?.value ??
    item.suggestedFix?.value ??
    item.auditTrail?.afterValue ??
    "";
  const reason =
    override?.reason ??
    item.suggestedFix?.reason ??
    item.auditTrail?.reason ??
    "";
  const timestamp =
    override?.appliedAt ?? item.auditTrail?.timestamp ?? "";

  let applied: "Yes" | "No" | "N/A" = "N/A";
  let actor: AuditFixRecord["actor"] | "user-applied" | "none" = "none";
  let action: AuditFixRecord["action"] | "none" = "none";

  if (override) {
    if (item.normalized === override.value) {
      applied = "Yes";
      actor = "user-applied";
      action = "applied";
    } else {
      applied = "No";
      actor = "user-reverted";
      action = "reverted";
    }
  } else if (item.suggestedFix) {
    applied = "No";
    actor = "system-deterministic";
    action = "suggested";
  }

  const normalizedCollision = item.collision?.normalizedCollision ?? false;
  const canonicalKey = item.collision?.canonicalKey ?? item.normalized;

  return {
    ruleId,
    beforeValue,
    afterValue,
    reason,
    applied,
    actor,
    action,
    timestamp,
    normalizedCollision,
    canonicalKey,
  };
}

export function buildSafeCsvContent(
  items: ParsedIdentifier[],
  appliedOverrides?: Record<number, AppliedFixOverride>
): string {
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
    "rule_id",
    "fix_reason",
    "fix_applied",
    "audit_actor",
    "audit_action",
    "audit_timestamp",
    "normalized_collision",
  ];

  const rows = items.map((item) => {
    const issueSummary = item.issues.map((i) => i.message).join(" | ");
    const audit = resolveRowAuditState(item, appliedOverrides);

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
      audit.afterValue || item.suggestedFix?.value || "",
      getFixConfidenceLabel(item.suggestedFix),
      issueSummary,
      audit.ruleId,
      audit.reason,
      audit.applied === "N/A" ? "" : audit.applied,
      audit.actor === "none" ? "" : audit.actor,
      audit.action === "none" ? "" : audit.action,
      audit.timestamp,
      audit.normalizedCollision ? "YES" : "NO",
    ];

    return fields.map(neutralizeSpreadsheetCell).join(",");
  });

  return `\uFEFF${[headers.map(neutralizeSpreadsheetCell).join(","), ...rows].join("\r\n")}`;
}

export function buildAuditJsonContent(
  items: ParsedIdentifier[],
  appliedOverrides?: Record<number, AppliedFixOverride>
): string {
  const exportedAt = new Date().toISOString();
  const entries = items.map((item) => {
    const audit = resolveRowAuditState(item, appliedOverrides);
    return {
      lineNumber: item.lineNumber,
      rawInput: item.rawInput,
      normalized: item.normalized,
      isValid: item.isValid,
      entityKind: item.entityKind,
      collision: {
        isDuplicate: item.isDuplicate,
        duplicateOfLine: item.duplicateOfLine,
        normalizedCollision: audit.normalizedCollision,
        canonicalKey: audit.canonicalKey,
      },
      auditTrail: {
        ruleId: audit.ruleId || "NONE",
        beforeValue: audit.beforeValue,
        afterValue: audit.afterValue,
        reason: audit.reason,
        actor: audit.actor,
        action: audit.action,
        applied: audit.applied,
        timestamp: audit.timestamp || null,
      },
      issues: item.issues.map((i) => i.message),
    };
  });

  const payload: AuditJsonExportPayload = {
    schemaVersion: "1.0",
    exportedAt,
    totalRows: items.length,
    validRows: items.filter((i) => i.isValid).length,
    invalidRows: items.filter((i) => !i.isValid).length,
    duplicateRows: items.filter((i) => i.isDuplicate).length,
    normalizedCollisions: entries.filter((e) => e.collision.normalizedCollision)
      .length,
    entries,
  };

  return JSON.stringify(payload, null, 2);
}