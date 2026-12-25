import test from "node:test";
import assert from "node:assert/strict";

const FORMULA_TRIGGERS = /^[=+\-@\t\r]/;
const MAX_BATCH_LINES = 15000;
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

function stripBomAndNormalizeNewlines(input) {
  return input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
}

function neutralizeSpreadsheetCell(value) {
  const cleaned = stripBomAndNormalizeNewlines(value);
  const safeValue = FORMULA_TRIGGERS.test(cleaned) ? `'${cleaned}` : cleaned;
  return `"${safeValue.replace(/"/g, '""')}"`;
}

function validateBatchGuardrails(rawText) {
  const normalized = stripBomAndNormalizeNewlines(rawText);
  const byteLength = new TextEncoder().encode(normalized).length;
  const lines = normalized.length === 0 ? [] : normalized.split("\n");
  const lineCount = lines.length;

  if (byteLength > MAX_UPLOAD_BYTES) {
    return { ok: false, lineCount, error: "size" };
  }
  if (lineCount > MAX_BATCH_LINES) {
    return { ok: false, lineCount, error: "lines" };
  }
  if (lineCount >= 5000) {
    return { ok: true, lineCount, warning: "5k+" };
  }
  return { ok: true, lineCount };
}

test("strips UTF-8 BOM and normalizes CRLF/CR newlines", () => {
  const input = "\uFEFFL17110MH1973PLC019786\r\nAAA-1234\rU62013MH2023PTC411571";
  assert.equal(
    stripBomAndNormalizeNewlines(input),
    "L17110MH1973PLC019786\nAAA-1234\nU62013MH2023PTC411571"
  );
});

test("neutralizes spreadsheet formula injection triggers", () => {
  assert.equal(neutralizeSpreadsheetCell("=SUM(1,1)"), `"'=SUM(1,1)"`);
  assert.equal(
    neutralizeSpreadsheetCell(`+cmd|'/C calc'!A0`),
    `"'+cmd|'/C calc'!A0"`
  );
  assert.equal(neutralizeSpreadsheetCell("-2+3"), `"'-2+3"`);
  assert.equal(neutralizeSpreadsheetCell("@SUM(A1)"), `"'@SUM(A1)"`);
  assert.equal(neutralizeSpreadsheetCell("\tTAB"), `"'	TAB"`);
});

test("enforces 5k warning and 15k+ batch guardrail", () => {
  const sixK = Array(6000).fill("L17110MH1973PLC019786").join("\n");
  const sixteenK = Array(16000).fill("L17110MH1973PLC019786").join("\n");

  const check6k = validateBatchGuardrails(sixK);
  assert.equal(check6k.ok, true);
  assert.equal(check6k.warning, "5k+");

  const check16k = validateBatchGuardrails(sixteenK);
  assert.equal(check16k.ok, false);
  assert.equal(check16k.error, "lines");
});
