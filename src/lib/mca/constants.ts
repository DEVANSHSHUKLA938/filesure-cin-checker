export const MCA_STATE_CODES: Record<string, string> = {
  AN: "Andaman & Nicobar Islands",
  AP: "Andhra Pradesh",
  AR: "Arunachal Pradesh",
  AS: "Assam",
  BR: "Bihar",
  CH: "Chandigarh",
  CT: "Chhattisgarh",
  DD: "Daman & Diu",
  DL: "Delhi",
  DN: "Dadra & Nagar Haveli",
  GA: "Goa",
  GJ: "Gujarat",
  HP: "Himachal Pradesh",
  HR: "Haryana",
  JH: "Jharkhand",
  JK: "Jammu & Kashmir",
  KA: "Karnataka",
  KL: "Kerala",
  LA: "Ladakh",
  LD: "Lakshadweep",
  MH: "Maharashtra",
  ML: "Meghalaya",
  MN: "Manipur",
  MP: "Madhya Pradesh",
  MZ: "Mizoram",
  NL: "Nagaland",
  OR: "Odisha",
  PB: "Punjab",
  PY: "Puducherry",
  RJ: "Rajasthan",
  SK: "Sikkim",
  TG: "Telangana",
  TN: "Tamil Nadu",
  TR: "Tripura",
  UP: "Uttar Pradesh",
  UR: "Uttarakhand",
  WB: "West Bengal",
};

// Common non-MCA abbreviations people mistakenly type in CINs
export const COMMON_STATE_MISTAKES: Record<
  string,
  { correctCode: string; stateName: string }
> = {
  TS: { correctCode: "TG", stateName: "Telangana" },
  UK: { correctCode: "UR", stateName: "Uttarakhand" },
  UT: { correctCode: "UR", stateName: "Uttarakhand" },
  UA: { correctCode: "UR", stateName: "Uttarakhand" },
  CG: { correctCode: "CT", stateName: "Chhattisgarh" },
  OD: { correctCode: "OR", stateName: "Odisha" },
  PO: { correctCode: "PY", stateName: "Puducherry" },
  ND: { correctCode: "DL", stateName: "Delhi" },
  BH: { correctCode: "BR", stateName: "Bihar" },
  KR: { correctCode: "KL", stateName: "Kerala" },
  KN: { correctCode: "KA", stateName: "Karnataka" },
};

export const MCA_COMPANY_TYPES: Record<string, string> = {
  PTC: "Private Limited Company",
  PLC: "Public Limited Company",
  OPC: "One Person Company",
  GOI: "Central Government Company",
  SGC: "State Government Company",
  FTC: "Subsidiary of a Foreign Company",
  FLC: "Financial Lease Company (Public)",
  NPL: "Not-for-Profit (Section 8) Company",
  GAP: "Public Company Limited by Guarantee",
  GAT: "Private Company Limited by Guarantee",
  ULL: "Public Unlimited Company",
  ULT: "Private Unlimited Company",
};

export const COMMON_COMPANY_TYPE_MISTAKES: Record<string, string> = {
  PVT: "MCA uses 'PTC' for Private Limited Companies, not 'PVT'.",
  PUB: "MCA uses 'PLC' for Public Limited Companies, not 'PUB'.",
  LTD: "MCA uses 'PLC' (Public) or 'PTC' (Private), not 'LTD'.",
  GOV: "MCA uses 'GOI' (Central Govt) or 'SGC' (State Govt), not 'GOV'.",
  SEC: "MCA uses 'NPL' for Section 8 Not-for-Profit Companies.",
  LLP: "LLPs do not have a 21-char CIN — they use a 7-char LLPIN (e.g., AAA-1234).",
};

// Safe deterministic replacements for 1-click Auto-Fix
export const AUTO_FIX_COMPANY_TYPES: Record<string, string> = {
  PVT: "PTC",
  PUB: "PLC",
  SEC: "NPL",
};

// Earliest valid statutory incorporation year in India (Joint Stock Companies Act, 1850)
export const MIN_INCORPORATION_YEAR = 1850;
// One Person Company (OPC) was introduced under Companies Act, 2013 (effective April 2014)
export const MIN_OPC_YEAR = 2014;

/**
 * Returns the broad NIC-2008 economic sector for a 2-digit division (01–99).
 */
export function getNicSectorLabel(divisionStr: string): string | null {
  const div = Number(divisionStr);
  if (Number.isNaN(div) || div < 1 || div > 99) return null;

  if (div <= 3) return "Agriculture, Forestry & Fishing";
  if (div <= 9) return "Mining & Quarrying";
  if (div <= 33) return "Manufacturing & Industrial";
  if (div === 35) return "Electricity, Gas & Power Supply";
  if (div <= 39) return "Water Supply & Waste Management";
  if (div <= 43) return "Construction & Infrastructure";
  if (div <= 47) return "Wholesale & Retail Trade";
  if (div <= 53) return "Transport, Logistics & Storage";
  if (div <= 56) return "Hospitality & Food Services";
  if (div <= 63) return "Information Technology & Communications";
  if (div <= 66) return "Financial & Insurance Services";
  if (div === 68) return "Real Estate Activities";
  if (div <= 75) return "Professional, Scientific & Technical Services";
  if (div <= 82) return "Administrative & Business Support Services";
  if (div === 84) return "Public Administration & Defence";
  if (div === 85) return "Education";
  if (div <= 88) return "Healthcare & Social Work";
  if (div <= 93) return "Arts, Media & Recreation";
  return "Other Service Activities";
}