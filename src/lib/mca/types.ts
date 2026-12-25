export type EntityKind = "Company" | "LLP" | "Unknown";

export type ListingStatus = "Listed" | "Unlisted" | "Not applicable";

export type FilterKey = "all" | "valid" | "invalid" | "company" | "llp";

export type AuditActor = "system-deterministic" | "user-applied" | "user-reverted";

export type AuditMutationAction =
  | "suggested"
  | "applied"
  | "reverted"
  | "suppressed";

export interface CinSegments {
  listingCode: string;
  nicCode: string;
  stateCode: string;
  year: string;
  companyTypeCode: string;
  registrationNumber: string;
}

export interface DiagnosticIssue {
  segment:
    | "length"
    | "format"
    | "listing"
    | "nic"
    | "state"
    | "year"
    | "companyType"
    | "registration";
  message: string;
}

export interface SuggestedFix {
  value: string;
  reason: string;
  confidence?: number;
  ruleId?: string;
}

export interface AuditFixRecord {
  ruleId: string;
  beforeValue: string;
  afterValue: string;
  reason: string;
  actor: AuditActor;
  action: AuditMutationAction;
  timestamp: string;
  confidence?: number;
}

export interface AuditCollisionInfo {
  isDuplicate: boolean;
  duplicateOfLine: number | null;
  normalizedCollision: boolean;
  canonicalKey: string;
}

export interface ParsedIdentifier {
  id: string;
  lineNumber: number;
  rawInput: string;
  normalized: string;
  isValid: boolean;
  entityKind: EntityKind;
  listingStatus: ListingStatus;
  stateCode: string | null;
  stateName: string | null;
  incorporationYear: number | null;
  companyAge: number | null;
  companyTypeCode: string | null;
  companyTypeLabel: string | null;
  nicCode: string | null;
  industryDivision: string | null;
  industrySector: string | null;
  registrationNumber: string | null;
  segments: CinSegments | null;
  issues: DiagnosticIssue[];
  notice: string | null;
  suggestedFix: SuggestedFix | null;
  isDuplicate: boolean;
  duplicateOfLine: number | null;
  auditTrail?: AuditFixRecord | null;
  collision?: AuditCollisionInfo | null;
}

export interface BatchSummary {
  total: number;
  valid: number;
  invalid: number;
  companies: number;
  llps: number;
  duplicates: number;
  fixable: number;
}