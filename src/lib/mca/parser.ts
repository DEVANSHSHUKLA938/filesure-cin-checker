import {
  AUTO_FIX_COMPANY_TYPES,
  COMMON_COMPANY_TYPE_MISTAKES,
  COMMON_STATE_MISTAKES,
  MCA_COMPANY_TYPES,
  MCA_STATE_CODES,
  MIN_INCORPORATION_YEAR,
  MIN_OPC_YEAR,
  getNicSectorLabel,
} from "./constants";
import type {
  AuditCollisionInfo,
  AuditFixRecord,
  BatchSummary,
  DiagnosticIssue,
  ParsedIdentifier,
  SuggestedFix,
} from "./types";

const CURRENT_YEAR = new Date().getFullYear();

function sanitizeLine(raw: string): {
  cleaned: string;
  hadWrappingNoise: boolean;
} {
  const withoutInvisible = raw.replace(/[\u200B-\u200D\uFEFF\u00A0]/g, "");
  const trimmed = withoutInvisible.trim();
  const unwrapped = trimmed.replace(/^["',;\s]+|["',;\s]+$/g, "");
  return {
    cleaned: unwrapped.toUpperCase(),
    hadWrappingNoise: unwrapped !== trimmed,
  };
}

function looksLikeMultipleIds(cleaned: string): boolean {
  if (/[,;|]/.test(cleaned)) {
    const parts = cleaned
      .split(/[,;|]+/)
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length >= 2) return true;
  }

  const spaceTokens = cleaned.split(/\s+/).filter(Boolean);
  if (spaceTokens.length >= 2) {
    const joinedLength = spaceTokens.join("").length;
    if (joinedLength !== 7 && joinedLength !== 21 && cleaned.length >= 14) {
      return true;
    }
  }

  return false;
}

function buildAuditTrail(
  beforeValue: string,
  suggestedFix: SuggestedFix | null,
  timestamp: string
): AuditFixRecord | null {
  if (!suggestedFix) return null;

  return {
    ruleId: suggestedFix.ruleId ?? "MCA-DETERMINISTIC-FIX",
    beforeValue,
    afterValue: suggestedFix.value,
    reason: suggestedFix.reason,
    actor: "system-deterministic",
    action: "suggested",
    timestamp,
    confidence: suggestedFix.confidence,
  };
}

function parseLlpin(
  rawInput: string,
  cleaned: string,
  lineNumber: number,
  hadWrappingNoise: boolean
): ParsedIdentifier | null {
  if (looksLikeMultipleIds(cleaned)) return null;

  const compact = cleaned.replace(/\s+/g, "");
  const noHyphen = compact.replace(/-/g, "");

  const looksLikeLlpin =
    (compact.includes("-") && noHyphen.length <= 12) ||
    (noHyphen.length >= 6 && noHyphen.length <= 9 && /^[A-Z0-9]+$/.test(noHyphen));

  if (!looksLikeLlpin) return null;

  const issues: DiagnosticIssue[] = [];
  const exactMatch = compact.match(/^([A-Z]{3})-?(\d{4})$/);

  if (exactMatch) {
    const [, letters, digits] = exactMatch;
    const normalized = `${letters}-${digits}`;

    if (digits === "0000") {
      issues.push({
        segment: "registration",
        message: "LLPIN serial number cannot be '0000' (must be 0001–9999).",
      });
    }

    const notices: string[] = [];
    if (!compact.includes("-")) {
      notices.push(`Normalized missing hyphen to ${normalized}.`);
    }
    if (hadWrappingNoise) {
      notices.push("Cleaned surrounding quotes or punctuation.");
    }

    return {
      id: `${lineNumber}-${normalized}`,
      lineNumber,
      rawInput,
      normalized,
      isValid: issues.length === 0,
      entityKind: "LLP",
      listingStatus: "Unlisted",
      stateCode: null,
      stateName: null,
      incorporationYear: null,
      companyAge: null,
      companyTypeCode: "LLP",
      companyTypeLabel: "Limited Liability Partnership",
      nicCode: null,
      industryDivision: null,
      industrySector: null,
      registrationNumber: digits,
      segments: null,
      issues,
      notice: issues.length === 0 && notices.length > 0 ? notices.join(" ") : null,
      suggestedFix: null,
      isDuplicate: false,
      duplicateOfLine: null,
      auditTrail: null,
      collision: null,
    };
  }

  let suggestedFix: SuggestedFix | null = null;

  if (compact.includes("-")) {
    const parts = compact.split("-");
    if (parts.length !== 2) {
      issues.push({
        segment: "format",
        message: "LLPIN must have exactly one hyphen in the format AAA-1234.",
      });
    } else {
      const [prefix, suffix] = parts;
      if (!/^[A-Z]{3}$/.test(prefix)) {
        issues.push({
          segment: "format",
          message: `LLPIN prefix '${prefix || "(empty)"}' must be exactly 3 letters (A–Z).`,
        });
      }
      if (!/^\d{4}$/.test(suffix)) {
        const hasLetterO = /O/.test(suffix);
        issues.push({
          segment: "registration",
          message: hasLetterO
            ? `LLPIN suffix '${suffix}' contains letter 'O' — expected 4 digits (0–9).`
            : `LLPIN suffix '${suffix || "(empty)"}' must be exactly 4 digits.`,
        });

        if (/^[A-Z]{3}$/.test(prefix) && /^[0-9O]{4}$/.test(suffix) && hasLetterO) {
          const fixedDigits = suffix.replace(/O/g, "0");
          if (fixedDigits !== "0000") {
            suggestedFix = {
              value: `${prefix}-${fixedDigits}`,
              reason: `${suffix} → ${fixedDigits}`,
              ruleId: "LLPIN-OCR-ZERO-FIX",
            };
          }
        }
      }
    }
  } else {
    issues.push({
      segment: "length",
      message: `Invalid identifier '${compact}' (${noHyphen.length} chars). Expected 7-char LLPIN (AAA-1234) or 21-char CIN.`,
    });
  }

  return {
    id: `${lineNumber}-${compact}`,
    lineNumber,
    rawInput,
    normalized: compact,
    isValid: false,
    entityKind: "LLP",
    listingStatus: "Not applicable",
    stateCode: null,
    stateName: null,
    incorporationYear: null,
    companyAge: null,
    companyTypeCode: null,
    companyTypeLabel: null,
    nicCode: null,
    industryDivision: null,
    industrySector: null,
    registrationNumber: null,
    segments: null,
    issues,
    notice: null,
    suggestedFix,
    isDuplicate: false,
    duplicateOfLine: null,
    auditTrail: null,
    collision: null,
  };
}

function buildCinSuggestedFix(segments: {
  listingCode: string;
  nicCode: string;
  stateCode: string;
  yearStr: string;
  companyTypeCode: string;
  registrationNumber: string;
}): SuggestedFix | null {
  const fixReasons: string[] = [];
  const ruleIds: string[] = [];

  // 1. Listing
  let fixListing = segments.listingCode;
  if (fixListing === "1" || fixListing === "I") {
    fixListing = "L";
    fixReasons.push(`${segments.listingCode} → L`);
    ruleIds.push("CIN-LISTING-OCR-L");
  }
  if (fixListing !== "L" && fixListing !== "U") return null;

  // 2. NIC
  let fixNic = segments.nicCode;
  if (!/^\d{5}$/.test(fixNic) && /^[0-9O]{5}$/.test(fixNic)) {
    fixNic = fixNic.replace(/O/g, "0");
    fixReasons.push(`NIC ${segments.nicCode} → ${fixNic}`);
    ruleIds.push("CIN-NIC-OCR-ZERO");
  }
  if (!/^\d{5}$/.test(fixNic) || fixNic.startsWith("00")) return null;

  // 3. State
  let fixState = segments.stateCode;
  if (!MCA_STATE_CODES[fixState] && COMMON_STATE_MISTAKES[fixState]) {
    fixState = COMMON_STATE_MISTAKES[fixState].correctCode;
    fixReasons.push(`${segments.stateCode} → ${fixState}`);
    ruleIds.push(`CIN-STATE-ALIAS-${segments.stateCode}-${fixState}`);
  }
  if (!MCA_STATE_CODES[fixState]) return null;

  // 4. Year
  let fixYear = segments.yearStr;
  if (!/^\d{4}$/.test(fixYear) && /^[0-9O]{4}$/.test(fixYear)) {
    fixYear = fixYear.replace(/O/g, "0");
    fixReasons.push(`${segments.yearStr} → ${fixYear}`);
    ruleIds.push("CIN-YEAR-OCR-ZERO");
  }
  if (!/^\d{4}$/.test(fixYear)) return null;
  const yearNum = Number(fixYear);
  if (yearNum < MIN_INCORPORATION_YEAR || yearNum > CURRENT_YEAR) return null;

  // 5. Company Type
  let fixType = segments.companyTypeCode;
  if (!MCA_COMPANY_TYPES[fixType] && AUTO_FIX_COMPANY_TYPES[fixType]) {
    fixType = AUTO_FIX_COMPANY_TYPES[fixType];
    fixReasons.push(`${segments.companyTypeCode} → ${fixType}`);
    ruleIds.push(`CIN-TYPE-ALIAS-${segments.companyTypeCode}-${fixType}`);
  }
  if (!MCA_COMPANY_TYPES[fixType]) return null;

  // 6. Registration Number
  let fixReg = segments.registrationNumber;
  if (!/^\d{6}$/.test(fixReg) && /^[0-9O]{6}$/.test(fixReg)) {
    fixReg = fixReg.replace(/O/g, "0");
    fixReasons.push(`Reg ${segments.registrationNumber} → ${fixReg}`);
    ruleIds.push("CIN-REG-OCR-ZERO");
  }
  if (!/^\d{6}$/.test(fixReg) || fixReg === "000000") return null;

  // 7. Cross-field legal checks must also pass
  if (fixType === "OPC" && (yearNum < MIN_OPC_YEAR || fixListing === "L")) {
    return null;
  }

  if (fixReasons.length === 0) return null;

  return {
    value: `${fixListing}${fixNic}${fixState}${fixYear}${fixType}${fixReg}`,
    reason: fixReasons.join(", "),
    ruleId: ruleIds.join("+"),
  };
}

function parseCin(
  rawInput: string,
  cleaned: string,
  lineNumber: number,
  hadWrappingNoise: boolean
): ParsedIdentifier {
  const issues: DiagnosticIssue[] = [];
  const notices: string[] = [];

  if (hadWrappingNoise) {
    notices.push("Cleaned surrounding quotes or punctuation.");
  }

  const noSpaces = cleaned.replace(/\s+/g, "");
  const hadInternalSpaces = noSpaces !== cleaned && noSpaces.length === 21;
  const candidate = hadInternalSpaces ? noSpaces : cleaned;

  if (hadInternalSpaces) {
    notices.push("Removed internal spaces inside CIN.");
  }

  if (looksLikeMultipleIds(cleaned) && !hadInternalSpaces) {
    return {
      id: `${lineNumber}-${cleaned.slice(0, 24)}`,
      lineNumber,
      rawInput,
      normalized: cleaned,
      isValid: false,
      entityKind: "Unknown",
      listingStatus: "Not applicable",
      stateCode: null,
      stateName: null,
      incorporationYear: null,
      companyAge: null,
      companyTypeCode: null,
      companyTypeLabel: null,
      nicCode: null,
      industryDivision: null,
      industrySector: null,
      registrationNumber: null,
      segments: null,
      issues: [
        {
          segment: "format",
          message:
            "Multiple values appear to be on the same line — paste one CIN or LLPIN per line.",
        },
      ],
      notice: null,
      suggestedFix: null,
      isDuplicate: false,
      duplicateOfLine: null,
      auditTrail: null,
      collision: null,
    };
  }

  if (candidate.length !== 21) {
    const diff = candidate.length - 21;
    const hint =
      diff > 0
        ? `${diff} extra ${diff === 1 ? "character" : "characters"}`
        : `${Math.abs(diff)} ${Math.abs(diff) === 1 ? "character" : "characters"} short`;

    return {
      id: `${lineNumber}-${candidate.slice(0, 24)}`,
      lineNumber,
      rawInput,
      normalized: candidate,
      isValid: false,
      entityKind: "Unknown",
      listingStatus: "Not applicable",
      stateCode: null,
      stateName: null,
      incorporationYear: null,
      companyAge: null,
      companyTypeCode: null,
      companyTypeLabel: null,
      nicCode: null,
      industryDivision: null,
      industrySector: null,
      registrationNumber: null,
      segments: null,
      issues: [
        {
          segment: "length",
          message: `Expected 21 characters for a CIN (got ${candidate.length} — ${hint}), or 7 characters for an LLPIN (AAA-1234).`,
        },
      ],
      notice: null,
      suggestedFix: null,
      isDuplicate: false,
      duplicateOfLine: null,
      auditTrail: null,
      collision: null,
    };
  }

  if (/[^A-Z0-9]/.test(candidate)) {
    const badChars = Array.from(new Set(candidate.match(/[^A-Z0-9]/g) ?? [])).join(" ");
    issues.push({
      segment: "format",
      message: `CIN can only contain letters and digits — found unexpected symbol(s): ${badChars}.`,
    });
  }

  const listingCode = candidate.slice(0, 1);
  const nicCode = candidate.slice(1, 6);
  const stateCode = candidate.slice(6, 8);
  const yearStr = candidate.slice(8, 12);
  const companyTypeCode = candidate.slice(12, 15);
  const registrationNumber = candidate.slice(15, 21);

  let listingStatus: ParsedIdentifier["listingStatus"] = "Not applicable";
  if (listingCode === "L") {
    listingStatus = "Listed";
  } else if (listingCode === "U") {
    listingStatus = "Unlisted";
  } else if (listingCode === "1" || listingCode === "I") {
    issues.push({
      segment: "listing",
      message: `Char 1 is '${listingCode}' — did you mean 'L' (Listed)? First character must be 'L' or 'U'.`,
    });
  } else {
    issues.push({
      segment: "listing",
      message: `Char 1 ('${listingCode}') must be 'L' (Listed) or 'U' (Unlisted).`,
    });
  }

  if (!/^\d{5}$/.test(nicCode)) {
    const hasO = /O/.test(nicCode);
    issues.push({
      segment: "nic",
      message: hasO
        ? `Chars 2–6 NIC code '${nicCode}' contains letter 'O' instead of digit '0'.`
        : `Chars 2–6 NIC industry code '${nicCode}' must be 5 digits.`,
    });
  } else if (nicCode === "00000" || nicCode.startsWith("00")) {
    issues.push({
      segment: "nic",
      message: `NIC code '${nicCode}' has invalid division '00' (valid divisions are 01–99).`,
    });
  }

  const stateName = MCA_STATE_CODES[stateCode] ?? null;
  if (!stateName) {
    if (!/^[A-Z]{2}$/.test(stateCode)) {
      issues.push({
        segment: "state",
        message: `Chars 7–8 state code '${stateCode}' must be 2 letters (e.g., MH, DL, KA).`,
      });
    } else if (COMMON_STATE_MISTAKES[stateCode]) {
      const fix = COMMON_STATE_MISTAKES[stateCode];
      issues.push({
        segment: "state",
        message: `Invalid MCA state code '${stateCode}' — MCA uses '${fix.correctCode}' for ${fix.stateName}.`,
      });
    } else {
      issues.push({
        segment: "state",
        message: `Unrecognized MCA state/UT code '${stateCode}' at chars 7–8.`,
      });
    }
  }

  let incorporationYear: number | null = null;
  if (!/^\d{4}$/.test(yearStr)) {
    const hasO = /O/.test(yearStr);
    issues.push({
      segment: "year",
      message: hasO
        ? `Chars 9–12 year '${yearStr}' contains letter 'O' instead of digit '0'.`
        : `Chars 9–12 incorporation year '${yearStr}' must be a 4-digit year.`,
    });
  } else {
    const parsedYear = Number(yearStr);
    if (parsedYear > CURRENT_YEAR) {
      issues.push({
        segment: "year",
        message: `Incorporation year ${parsedYear} is in the future (cannot exceed ${CURRENT_YEAR}).`,
      });
    } else if (parsedYear < MIN_INCORPORATION_YEAR) {
      issues.push({
        segment: "year",
        message: `Incorporation year ${parsedYear} is before ${MIN_INCORPORATION_YEAR}.`,
      });
    } else {
      incorporationYear = parsedYear;
    }
  }

  const companyTypeLabel = MCA_COMPANY_TYPES[companyTypeCode] ?? null;
  if (!companyTypeLabel) {
    if (!/^[A-Z]{3}$/.test(companyTypeCode)) {
      issues.push({
        segment: "companyType",
        message: `Chars 13–15 company type '${companyTypeCode}' must be 3 letters (e.g., PTC, PLC, OPC).`,
      });
    } else if (COMMON_COMPANY_TYPE_MISTAKES[companyTypeCode]) {
      issues.push({
        segment: "companyType",
        message: `Invalid company type '${companyTypeCode}' — ${COMMON_COMPANY_TYPE_MISTAKES[companyTypeCode]}`,
      });
    } else {
      issues.push({
        segment: "companyType",
        message: `Unrecognized MCA company type '${companyTypeCode}' at chars 13–15.`,
      });
    }
  }

  if (!/^\d{6}$/.test(registrationNumber)) {
    const hasO = /O/.test(registrationNumber);
    issues.push({
      segment: "registration",
      message: hasO
        ? `Chars 16–21 registration number '${registrationNumber}' contains letter 'O' instead of digit '0'.`
        : `Chars 16–21 ROC registration number '${registrationNumber}' must be 6 digits.`,
    });
  } else if (registrationNumber === "000000") {
    issues.push({
      segment: "registration",
      message: "ROC registration number cannot be '000000'.",
    });
  }

  if (
    companyTypeCode === "OPC" &&
    incorporationYear !== null &&
    incorporationYear < MIN_OPC_YEAR
  ) {
    issues.push({
      segment: "year",
      message: `One Person Companies (OPC) began in ${MIN_OPC_YEAR} under the Companies Act, 2013 — year ${incorporationYear} is invalid for an OPC.`,
    });
  }

  if (listingCode === "L" && companyTypeCode === "OPC") {
    issues.push({
      segment: "listing",
      message: "A One Person Company (OPC) cannot be Listed ('L').",
    });
  }

  if (listingCode === "L" && companyTypeCode === "PTC" && issues.length === 0) {
    notices.push(
      "Listed Private Company — typically indicates listed debt securities (NCDs)."
    );
  }

  const validNic = /^\d{5}$/.test(nicCode) && !nicCode.startsWith("00");
  const industryDivision = validNic ? nicCode.slice(0, 2) : null;
  const industrySector = industryDivision
    ? getNicSectorLabel(industryDivision)
    : null;

  const suggestedFix =
    issues.length > 0
      ? buildCinSuggestedFix({
          listingCode,
          nicCode,
          stateCode,
          yearStr,
          companyTypeCode,
          registrationNumber,
        })
      : null;

  return {
    id: `${lineNumber}-${candidate}`,
    lineNumber,
    rawInput,
    normalized: candidate,
    isValid: issues.length === 0,
    entityKind: "Company",
    listingStatus,
    stateCode: stateName ? stateCode : null,
    stateName,
    incorporationYear,
    companyAge:
      incorporationYear !== null
        ? Math.max(0, CURRENT_YEAR - incorporationYear)
        : null,
    companyTypeCode: companyTypeLabel ? companyTypeCode : null,
    companyTypeLabel,
    nicCode: validNic ? nicCode : null,
    industryDivision,
    industrySector,
    registrationNumber: /^\d{6}$/.test(registrationNumber)
      ? registrationNumber
      : null,
    segments: {
      listingCode,
      nicCode,
      stateCode,
      year: yearStr,
      companyTypeCode,
      registrationNumber,
    },
    issues,
    notice: issues.length === 0 && notices.length > 0 ? notices.join(" ") : null,
    suggestedFix,
    isDuplicate: false,
    duplicateOfLine: null,
    auditTrail: null,
    collision: null,
  };
}

export function parseBatchInput(
  rawText: string,
  auditTimestamp = "1970-01-01T00:00:00.000Z"
): ParsedIdentifier[] {
  const rawLines = rawText.split(/\r?\n/);
  const results: ParsedIdentifier[] = [];
  const seenNormalized = new Map<string, number>();
  const seenCanonical = new Map<string, number>();
  // Deterministic default keeps Next.js static prerendering pure; callers can pass an explicit ISO timestamp.

  rawLines.forEach((rawLine, idx) => {
    if (rawLine.trim().length === 0) return;

    const lineNumber = idx + 1;
    const { cleaned, hadWrappingNoise } = sanitizeLine(rawLine);
    if (cleaned.length === 0) return;

    const llpResult = parseLlpin(rawLine.trim(), cleaned, lineNumber, hadWrappingNoise);
    const parsed =
      llpResult ?? parseCin(rawLine.trim(), cleaned, lineNumber, hadWrappingNoise);

    const key = parsed.normalized;
    const firstSeen = seenNormalized.get(key);
    const canonicalKey = parsed.suggestedFix?.value ?? key;
    const firstCanonicalSeen = seenCanonical.get(canonicalKey);

    if (firstSeen !== undefined) {
      parsed.isDuplicate = true;
      parsed.duplicateOfLine = firstSeen;
    } else {
      seenNormalized.set(key, lineNumber);
    }

    const normalizedCollision =
      firstSeen === undefined && firstCanonicalSeen !== undefined;

    if (firstCanonicalSeen === undefined) {
      seenCanonical.set(canonicalKey, lineNumber);
    }

    const collision: AuditCollisionInfo = {
      isDuplicate: parsed.isDuplicate,
      duplicateOfLine: parsed.duplicateOfLine,
      normalizedCollision,
      canonicalKey,
    };

    parsed.collision = collision;
    parsed.auditTrail = buildAuditTrail(
      parsed.normalized,
      parsed.suggestedFix,
      auditTimestamp
    );

    results.push(parsed);
  });

  return results;
}

export function summarizeBatch(items: ParsedIdentifier[]): BatchSummary {
  let valid = 0;
  let invalid = 0;
  let companies = 0;
  let llps = 0;
  let duplicates = 0;
  let fixable = 0;

  for (const item of items) {
    if (item.isValid) valid++;
    else invalid++;

    if (item.entityKind === "Company") companies++;
    if (item.entityKind === "LLP") llps++;
    if (item.isDuplicate) duplicates++;
    if (item.suggestedFix) fixable++;
  }

  return {
    total: items.length,
    valid,
    invalid,
    companies,
    llps,
    duplicates,
    fixable,
  };
}