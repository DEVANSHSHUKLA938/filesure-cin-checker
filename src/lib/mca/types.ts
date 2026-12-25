export type EntityKind = "Company" | "LLP" | "Unknown";

export type ListingStatus = "Listed" | "Unlisted" | "Not applicable";

export type FilterKey = "all" | "valid" | "invalid" | "company" | "llp";

export interface BatchViewFilters {
  activeFilter: FilterKey;
  searchQuery: string;
  onlyFixable: boolean;
  onlyDuplicates: boolean;
}

export type DiagnosticSegment =
  | "length"
  | "format"
  | "listing"
  | "nic"
  | "state"
  | "year"
  | "companyType"
  | "registration";

export interface CinSegments {
  listingCode: string;
  nicCode: string;
  stateCode: string;
  year: string;
  companyTypeCode: string;
  registrationNumber: string;
}

export interface DiagnosticIssue {
  segment: DiagnosticSegment;
  message: string;
}

export interface FixFieldChange {
  segment: DiagnosticSegment | "hyphen";
  before: string;
  after: string;
}

export interface SuggestedFix {
  value: string;
  reason: string;
  confidence?: number;
  autoApplicable?: boolean;
  changes?: FixFieldChange[];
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