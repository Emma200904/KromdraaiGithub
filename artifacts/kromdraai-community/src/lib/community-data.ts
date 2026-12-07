export type Lang = "en" | "af";
export type FeedKey = "businesses" | "marketplace" | "events" | "notices";

export type CommunityRow = Record<string, string | boolean | undefined> & {
  _id?: string;
  _sample?: boolean;
  Status?: string;
  Sold_At?: string;
  Timestamp?: string;
  Expires_At?: string;
  Duration_Hours?: string;
  Type?: string;
  Category?: string;
};

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;

function parseTimestampMs(raw?: string): number | null {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? null : parsed;
}
function normalizeCanonicalCategory(raw: string): string {
  const lower = raw.trim().toLowerCase();
  if (
    lower.includes("restaurant / bar") ||
    lower.includes("restaurant / kroeg")
  ) {
    return "Restaurant / Bar";
  }
  if (
    lower.includes("shops, groceries & gas") ||
    lower.includes("winkels, kruideniers & gas")
  ) {
    return "Shops, Groceries & Gas";
  }
  if (
    lower.includes("farm & agricultural") ||
    lower.includes("plaas & landbou")
  ) {
    return "Farm & Agricultural";
  }
  if (
    lower.includes("home & maintenance") ||
    lower.includes("huis & onderhoud")
  ) {
    return "Home & Maintenance";
  }
  if (
    lower.includes("health & pets") ||
    lower.includes("gesondheid & troeteldiere")
  ) {
    return "Health & Pets";
  }
  if (
    lower.includes("other services") ||
    lower.includes("ander dienste")
  ) {
    return "Other Services";
  }
  return raw.trim();
}

export function categoryMatches(
  actual: string | undefined,
  selected: string,
): boolean {
  if (!selected || selected === "All") return true;
  return (
    String(actual || "")
      .trim()
      .toLowerCase() === selected.trim().toLowerCase()
  );
}


export function localizeCategory(
  value: string | undefined,
  lang: Lang,
): string {
  const raw = String(value || "").trim();
  if (!raw) return "";
  const canonical = normalizeCanonicalCategory(raw);
  const mapAf: Record<string, string> = {
    All: "Alles",
    "Restaurant / Bar": "Restaurant / Kroeg",
    "Shops, Groceries & Gas": "Winkels, Kruideniers & Gas",
    "Farm & Agricultural": "Plaas & Landbou",
    "Home & Maintenance": "Huis & Onderhoud",
    "Health & Pets": "Gesondheid & Troeteldiere",
    "Other Services": "Ander Dienste",
    "Animals & Livestock": "Diere & Vee",
    "Farm & Equipment": "Plaas & Toerusting",
    "Household & Furniture": "Huisware & Meubels",
    "Vehicles & Trailers": "Voertuie & Sleepwaens",
    Other: "Ander",
    "Community Event": "Gemeenskapsgeleentheid",
    "Important Notice": "Belangrike Kennisgewing",
    "Lost & Found": "Verlore & Gevind",
    Fire: "Veldbrand",
    Roads: "Paaie",
    "Town Runs & Lifts": "Dorp-ritte & Saamry",
  };
  return lang === "af" ? mapAf[canonical] || canonical : canonical;
}
export function localizedBusinessText(
  row: CommunityRow,
  lang: Lang,
  enKeys: string | string[],
  afKeys: string | string[],
  fallback = "",
): string {
  const enList = Array.isArray(enKeys) ? enKeys : [enKeys];
  const afList = Array.isArray(afKeys) ? afKeys : [afKeys];
  const keys = lang === "af" ? [...afList, ...enList] : [...enList, ...afList];
  for (const key of keys) {
    const val = row[key];
    if (typeof val === "string" && val.trim()) return val.trim();
    if (val !== undefined && val !== null && typeof val !== "boolean") {
      const str = String(val).trim();
      if (str) return str;
    }
  }
  return fallback;
}

export function formatRandPrice(raw: string | undefined, lang: Lang): string {
  const value = String(raw || "").trim();
  if (!value) return "";
  if (lang === "af") {
    return value.replace(/\beach\b/gi, "elk");
  }
  return value;
}

export function isActiveMarketplaceListing(
  row: CommunityRow,
  nowMs = Date.now(),
): boolean {
  const status = String(row.Status || "AVAILABLE")
    .trim()
    .toUpperCase();
  if (status === "REMOVED" || status === "DELETED" || status === "EXPIRED")
    return false;
  if (status !== "SOLD") return true;

  const soldAtMs =
    parseTimestampMs(row.Sold_At) ?? parseTimestampMs(row.Timestamp);
  if (soldAtMs === null) return false;
  return nowMs - soldAtMs <= TWO_HOURS_MS;
}

export function isNoticeExpired(
  row: CommunityRow,
  nowMs = Date.now(),
): boolean {
  if (row._sample) return false;

  const explicitExpiry = parseTimestampMs(
    row.Expires_At || (row["Expires At"] as string),
  );
  if (explicitExpiry !== null) {
    return nowMs > explicitExpiry;
  }

  const createdMs = parseTimestampMs(
    row.Timestamp || (row["Date & Time"] as string),
  );
  if (createdMs === null) return false;

  const combinedText =
    `${row.Duration_Hours || ""} ${row.Duration || ""} ${row.Type || ""} ${row["Event / Notice Title"] || ""} ${row.Details || ""}`.toLowerCase();
  const is48h = /\b48\s*h(ours?|r)?\b/.test(combinedText);
  const is24h = /\b24\s*h(ours?|r)?\b/.test(combinedText);

  const ttlMs = is48h
    ? FORTY_EIGHT_HOURS_MS
    : is24h
      ? TWENTY_FOUR_HOURS_MS
      : FORTY_EIGHT_HOURS_MS;

  return nowMs - createdMs > ttlMs;
}

export function isImportantNotice24h(
  row: CommunityRow,
  nowMs = Date.now(),
): boolean {
  const typeStr = String(row.Type || row.Category || "")
    .trim()
    .toLowerCase();
  const isImportant =
    typeStr.includes("important notice") ||
    typeStr.includes("belangrike kennisgewing") ||
    String(row["Important Notice"] || "").toLowerCase() === "true" ||
    String(row["Important Notice"] || "").toLowerCase() === "yes";

  if (!isImportant) return false;

  const createdMs = parseTimestampMs(row.Timestamp);
  if (createdMs === null) return true;
  return nowMs - createdMs <= TWENTY_FOUR_HOURS_MS;
}

export function prepareFeedRows(
  kind: FeedKey,
  rows: CommunityRow[],
  nowMs = Date.now(),
): CommunityRow[] {
  return rows
    .filter((row) => {
      if (row._sample) return true;
      const status = String(row.Status || "")
        .trim()
        .toUpperCase();
      if (
        status === "REMOVED" ||
        status === "DELETED" ||
        status === "UNAUTHORIZED"
      )
        return false;
      if (kind === "notices") {
        return !isNoticeExpired(row, nowMs);
      }
      return true;
    })
    .map((row, idx) => ({
      ...row,
      _id: row._id || `${kind}-${idx}`,
    }));
}
