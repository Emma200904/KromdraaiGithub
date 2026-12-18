import {
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Papa from "papaparse";
import {
  AlertTriangle,
  ArrowUpRight,
  BellRing,
  CalendarDays,
  Car,
  ChevronRight,
  CircleHelp,
  Clock3,
  Compass,
  Flame,
  Home,
  Image as ImageIcon,
  Info,
  MapPin,
  MapPinned,
  MessageCircle,
  Minus,
  Navigation,
  PawPrint,
  PhoneCall,
  Plus,
  Route as RouteIcon,
  Search,
  ShoppingBasket,
  Store,
  X,
  ZoomIn,
} from "lucide-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ErrorBoundary } from "@/components/error-boundary";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Route, Switch, useLocation, Router as WouterRouter } from "wouter";
import {
  emergencyPhone,
  feedUrls,
  forms,
  plotMapBounds,
  plotMapPath,
  showWhatsAppSections,
  whatsappGroups,
} from "@/data/config";
import { MAP_VIEWBOX, PLOT_POLYGONS } from "@/data/Kromdraai_plot_polygons";
import {
  type CommunityRow,
  type FeedKey,
  type Lang,
  categoryMatches,
  formatRandPrice,
  isActiveMarketplaceListing,
  isImportantNotice24h,
  localizeCategory,
  prepareFeedRows,
} from "@/lib/community-data";
import {
  KROMDRAAI_MAP_BOUNDS,
  type PlotMapPoint,
  interpolatePlotCoordinates,
} from "@/lib/map-coordinates";
import { BusinessProfile } from "@/components/business-profile";
import { PhotoGallery, splitImageUrls } from "@/components/photo-gallery";
import { WeatherCard } from "@/components/weather-card";

const SNAKE_CATCHERS = [
  { labelEn: "Snake Catcher 1", labelAf: "Slangvanger 1", phone: "0829087815" },
  { labelEn: "Snake Catcher 2", labelAf: "Slangvanger 2", phone: "0825646892" },
];

type Section =
  | "home"
  | "notices"
  | "businesses"
  | "marketplace"
  | "map"
  | "events";
type Row = CommunityRow;
type FeedState = {
  status: "loading" | "ready" | "error";
  rows: Row[];
  error?: string;
};

type PlotPolygonRecord = {
  points: string;
  label: readonly [number, number] | [number, number];
};

const TYPED_PLOT_POLYGONS = PLOT_POLYGONS as Record<string, PlotPolygonRecord>;

const viewBoxParts = MAP_VIEWBOX.trim()
  .split(/\s+/)
  .map(Number);
const MAP_SVG_WIDTH =
  viewBoxParts[2] && Number.isFinite(viewBoxParts[2]) ? viewBoxParts[2] : 1000;
const MAP_SVG_HEIGHT =
  viewBoxParts[3] && Number.isFinite(viewBoxParts[3]) ? viewBoxParts[3] : 801.42;

const text = {
  en: {
    home: "Home",
    notices: "Notices",
    businesses: "Businesses",
    marketplace: "Buy & Sell",
    map: "Plot Map",
    events: "Events & Info",
    noticesFull: "Notice Board",
    subtitle: "A little closer to home",
    heroEyebrow: "Your neighbourhood, together",
    heroTitle: "Good things grow when we’re connected.",
    heroCopy:
      "A simple place to find local help, share what’s for sale, and stay in the loop around Kromdraai.",
    browseBusinesses: "Find a local business",
    browseMarket: "Browse the market",
    searchPlaceholder: "Search businesses, keywords, items, events, notices…",
    quickLinks: "Around the community",
    shortcutsCopy:
      "The people, services and useful places that make this home.",
    animals: "Animals & Livestock",
    mapShortcut: "Find a plot",
    noticeShortcut: "Notice Board",
    whatsappGroups: "Community WhatsApp groups",
    groupHint: "Choose a group to join the right conversation.",
    emergencyGroup: "Emergency",
    infoGroup: "Info & Services",
    buySellGroup: "Buy & Sell",
    socialGroup: "Social / Kekkelbek",
    unavailable: "Invite link not set",
    results: "Search results",
    noResults: "Nothing found just yet",
    noResultsCopy: "Try another name, keyword, service, item or event.",
    browseSections: "Browse a section",
    addBusiness: "Add / update a business",
    postItem: "Post an item",
    postEvent: "Post an event / notice",
    postNotice: "Post a notice",
    messageSeller: "Message Seller on WhatsApp",
    businessWhatsApp: "WhatsApp Business",
    agriculturalArea: "Kromdraai Landbouhoewes",
    businessIntro:
      "Local hands, useful services, good food and friendly faces.",
    marketIntro:
      "A neighbour-to-neighbour noticeboard for things that deserve another home.",
    eventIntro: "What’s happening nearby, and what residents should know.",
    noticeIntro: "Time-sensitive 24h & 48h community notices and alerts.",
    mapIntro:
      "Tap any plot on the Kromdraai Landbouhoewes map to drop a pin, view color-coded business plots, or open Google Maps directions.",
    all: "All",
    restaurant: "Restaurant / Bar",
    shop: "Shops, Groceries & Gas",
    farmCategory: "Farm & Agricultural",
    homeCategory: "Home & Maintenance",
    health: "Health & Pets",
    otherServices: "Other Services",
    animalsCategory: "Animals & Livestock",
    equipment: "Farm & Equipment",
    household: "Household & Furniture",
    vehicles: "Vehicles & Trailers",
    other: "Other",
    communityEvent: "Community Event",
    importantNotice: "Important Notice",
    lostFound: "Lost & Found",
    fireCategory: "Fire",
    roadsCategory: "Roads",
    townRunsCategory: "Town Runs & Lifts",
    important24hBadge: "24h Important Notice",
    plot: "Plot",
    details: "Details",
    directions: "Directions",
    contact: "WhatsApp",
    available: "Available",
    sold: "Sold",
    stillAvailable: "Hi! Is {item} on Kromdraai Community still available?",
    markSold: "Mark as Sold / Update Listing",
    fireQuickJump: "Fire",
    reference: "Ref",
    dateTime: "Date & time",
    location: "Location",
    noDescription: "No extra details were shared.",
    loading: "Loading community updates…",
    retry: "Try again",
    feedError: "This community list could not be loaded.",
    emptyFeed: "Nothing has been posted here yet.",
    samplePreview: "Sample Preview",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    resetMap: "Reset view",
    openMap: "Open plot map larger",
    tapMapHint: "Tap any plot on the map to drop a navigation pin",
    selectedPin: "Selected map spot",
    navigateGoogleMaps: "Navigate via Google Maps",
    clearPin: "Clear pin",
    imageFailed: "Image unavailable",
    emergency: "Emergency",
    callEmergency: "Call Emergency",
    emergencyWhatsApp: "Emergency WhatsApp",
    close: "Close image",
    fullImage: "Full image preview",
    language: "Switch to Afrikaans",
    clearSearch: "Clear search",
    search: "Search",
    count: "results",
    notice: "Useful community information",
    feedErrorHint: "Retry the list to load its latest updates.",
    directContact: "Contact seller",
    noContact: "WhatsApp contact not provided",
  },
  af: {
    home: "Tuis",
    notices: "Kennis.",
    businesses: "Besighede",
    marketplace: "Koop/Verkoop",
    map: "Kaart",
    events: "Gebeure",
    noticesFull: "Kennisgewingbord",
    subtitle: "Nader aan die huis",
    heroEyebrow: "Saam in jou gemeenskap",
    heroTitle: "Ons groei saam wanneer ons in verbinding is.",
    heroCopy:
      "Vind plaaslike hulp, deel wat te koop is en bly op hoogte van wat in Kromdraai gebeur.",
    browseBusinesses: "Vind ’n plaaslike besigheid",
    browseMarket: "Blaai deur die mark",
    searchPlaceholder: "Soek besighede, sleutelwoorde, items, gebeure…",
    quickLinks: "Rondom die gemeenskap",
    shortcutsCopy:
      "Die mense, dienste en nuttige plekke wat Kromdraai ’n tuiste maak.",
    animals: "Diere & Vee",
    mapShortcut: "Vind ’n erf",
    noticeShortcut: "Kennisgewingbord",
    whatsappGroups: "WhatsApp-groepe van die gemeenskap",
    groupHint: "Kies die groep wat by jou gesprek pas.",
    emergencyGroup: "Noodgevalle",
    infoGroup: "Inligting & Dienste",
    buySellGroup: "Koop & Verkoop",
    socialGroup: "Sosiaal / Kekkelbek",
    unavailable: "Uitnodigingskakel is nog nie opgestel nie",
    results: "Soekresultate",
    noResults: "Niks gevind nie",
    noResultsCopy:
      "Probeer ’n ander naam, sleutelwoord, diens, item of gebeurtenis.",
    browseSections: "Blaai deur ’n afdeling",
    addBusiness: "Voeg ’n besigheid by / dateer ’n inskrywing op",
    postItem: "Plaas ’n item",
    postEvent: "Plaas ’n geleentheid / kennisgewing",
    postNotice: "Plaas ’n kennisgewing",
    messageSeller: "Boodskap aan verkoper via WhatsApp",
    businessWhatsApp: "WhatsApp die besigheid",
    agriculturalArea: "Kromdraai Landbouhoewes",
    businessIntro:
      "Plaaslike hande, nuttige dienste, lekker kos en vriendelike gesigte.",
    marketIntro:
      "’n Buurtkennisgewingbord vir dinge wat ’n nuwe tuiste verdien.",
    eventIntro: "Wat naby gebeur en wat inwoners behoort te weet.",
    noticeIntro: "Tydsensitiewe 24u- & 48u-gemeenskapskennisgewings.",
    mapIntro:
      "Tik op enige erf op die Kromdraai Landbouhoewes-kaart om ’n pin te plaas, kleurgekodeerde besigheidserwe te sien of Google Maps oop te maak.",
    all: "Alles",
    restaurant: "Restaurant / Kroeg",
    shop: "Winkels, Kruideniers & Gas",
    farmCategory: "Plaas & Landbou",
    homeCategory: "Huis & Onderhoud",
    health: "Gesondheid & Troeteldiere",
    otherServices: "Ander Dienste",
    animalsCategory: "Diere & Vee",
    equipment: "Plaas & Toerusting",
    household: "Huisware & Meubels",
    vehicles: "Voertuie & Sleepwaens",
    other: "Ander",
    communityEvent: "Gemeenskapsgeleentheid",
    importantNotice: "Belangrike Kennisgewing",
    lostFound: "Verlore & Gevind",
    fireCategory: "Veldbrand",
    roadsCategory: "Paaie",
    townRunsCategory: "Dorp-ritte & Saamry",
    important24hBadge: "24u Belangrike Kennisgewing",
    plot: "Erf",
    details: "Besonderhede",
    directions: "Aanwysings",
    contact: "WhatsApp",
    available: "Beskikbaar",
    sold: "Verkoop",
    stillAvailable: "Hallo! Is {item} in Kromdraai nog beskikbaar?",
    markSold: "Merk as verkoop / Dateer advertensie op",
    fireQuickJump: "Veldbrand",
    reference: "Verwysing",
    dateTime: "Datum & tyd",
    location: "Ligging",
    noDescription: "Geen verdere besonderhede is gedeel nie.",
    loading: "Gemeenskapsnuus word gelaai…",
    retry: "Probeer weer",
    feedError: "Hierdie gemeenskapslys kon nie laai nie.",
    emptyFeed: "Daar is nog niks hier geplaas nie.",
    samplePreview: "Voorbeeld",
    zoomIn: "Zoem in",
    zoomOut: "Zoem uit",
    resetMap: "Herstel aansig",
    openMap: "Maak die erfkaart in ’n groter aansig oop",
    tapMapHint: "Tik enige plek op die kaart om ’n navigasie-pin te plaas",
    selectedPin: "Gekose kaartpunt",
    navigateGoogleMaps: "Navigeer met Google Maps",
    clearPin: "Verwyder pin",
    imageFailed: "Beeld nie beskikbaar nie",
    emergency: "Noodhulp",
    callEmergency: "Bel nooddienste",
    emergencyWhatsApp: "WhatsApp-noodgroep",
    close: "Maak beeld toe",
    fullImage: "Beeld in volskerm",
    language: "Skakel oor na Engels",
    clearSearch: "Vee soektog uit",
    search: "Soek",
    count: "resultate",
    notice: "Nuttige gemeenskapsinligting",
    feedErrorHint: "Retry the list to load its latest updates.",
    directContact: "Kontak verkoper",
    noContact: "Geen WhatsApp-kontak verskaf nie",
  },
} as const;

const categoryFilters: Record<Exclude<FeedKey, "notices">, string[]> = {
  businesses: [
    "All",
    "Restaurant / Bar",
    "Shops, Groceries & Gas",
    "Farm & Agricultural",
    "Home & Maintenance",
    "Health & Pets",
    "Other Services",
  ],
  marketplace: [
    "All",
    "Animals & Livestock",
    "Farm & Equipment",
    "Household & Furniture",
    "Vehicles & Trailers",
    "Other",
  ],
  events: [
    "All",
    "Important Notice",
    "Fire",
    "Community Event",
    "Lost & Found",
    "Roads",
    "Town Runs & Lifts",
  ],
};

type PlotPalette = { fill: string; stroke: string; label: string };

const plotCategoryColors: Record<string, PlotPalette> = {
  "Restaurant / Bar": {
    fill: "#d97706",
    stroke: "#92400e",
    label: "Restaurant / Bar",
  },
  "Shops, Groceries & Gas": {
    fill: "#e11d48",
    stroke: "#9f1239",
    label: "Shops & Gas",
  },
  "Farm & Agricultural": {
    fill: "#2d6a4f",
    stroke: "#1b4332",
    label: "Farm & Agri",
  },
  "Home & Maintenance": {
    fill: "#2563eb",
    stroke: "#1e40af",
    label: "Home & Trades",
  },
  "Health & Pets": {
    fill: "#0d9488",
    stroke: "#115e59",
    label: "Health & Pets",
  },
  "Other Services": {
    fill: "#7c3aed",
    stroke: "#5b21b6",
    label: "Services",
  },
};

const HEX_TO_CANONICAL_CATEGORY: Record<string, string> = {
  "#d97706": "Restaurant / Bar",
  "#e11d48": "Shops, Groceries & Gas",
  "#2d6a4f": "Farm & Agricultural",
  "#2563eb": "Home & Maintenance",
  "#0d9488": "Health & Pets",
  "#7c3aed": "Other Services",
};

const NAMED_COLOR_TO_PALETTE: Record<string, PlotPalette> = {
  amber: plotCategoryColors["Restaurant / Bar"],
  orange: plotCategoryColors["Restaurant / Bar"],
  rose: plotCategoryColors["Shops, Groceries & Gas"],
  red: plotCategoryColors["Shops, Groceries & Gas"],
  green: plotCategoryColors["Farm & Agricultural"],
  forest: plotCategoryColors["Farm & Agricultural"],
  blue: plotCategoryColors["Home & Maintenance"],
  teal: plotCategoryColors["Health & Pets"],
  purple: plotCategoryColors["Other Services"],
  violet: plotCategoryColors["Other Services"],
};

function resolveCanonicalCategory(raw: string): string {
  const clean = String(raw || "").trim();
  if (!clean) return "";
  const lower = clean.toLowerCase();
  if (HEX_TO_CANONICAL_CATEGORY[lower]) {
    return HEX_TO_CANONICAL_CATEGORY[lower];
  }
  return clean;
}

function darkenHex(hex: string, factor = 0.72): string {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean.slice(0, 6);
  if (!/^[0-9a-f]{6}$/i.test(full)) return "#1e293b";
  const r = Math.max(
    0,
    Math.min(255, Math.round(parseInt(full.slice(0, 2), 16) * factor)),
  );
  const g = Math.max(
    0,
    Math.min(255, Math.round(parseInt(full.slice(2, 4), 16) * factor)),
  );
  const b = Math.max(
    0,
    Math.min(255, Math.round(parseInt(full.slice(4, 6), 16) * factor)),
  );
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

function resolvePlotPalette(
  rawColourOrCategory: string | undefined,
  bizCategoryRaw: string,
  fallbackLabel: string,
): PlotPalette {
  const candidates = [
    resolveCanonicalCategory(rawColourOrCategory || ""),
    resolveCanonicalCategory(bizCategoryRaw || ""),
    String(rawColourOrCategory || "").trim(),
    String(bizCategoryRaw || "").trim(),
  ].filter(Boolean);

  for (const candidate of candidates) {
    const localizedEn = formatBusinessCategoryLabel(candidate, "en");
    if (plotCategoryColors[candidate]) {
      return plotCategoryColors[candidate];
    }
    if (plotCategoryColors[localizedEn]) {
      return plotCategoryColors[localizedEn];
    }

    const matchedKey = Object.keys(plotCategoryColors).find((key) =>
      matchesCategoryFilter(candidate, key, "en"),
    );
    if (matchedKey) {
      return plotCategoryColors[matchedKey];
    }

    if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(candidate)) {
      return {
        fill: candidate,
        stroke: darkenHex(candidate),
        label: localizedEn || fallbackLabel,
      };
    }

    const lower = candidate.toLowerCase();
    if (NAMED_COLOR_TO_PALETTE[lower]) {
      return {
        ...NAMED_COLOR_TO_PALETTE[lower],
        label: localizedEn || NAMED_COLOR_TO_PALETTE[lower].label,
      };
    }
  }

  return {
    fill: "#2d6a4f",
    stroke: "#1b4332",
    label:
      formatBusinessCategoryLabel(resolveCanonicalCategory(bizCategoryRaw), "en") ||
      fallbackLabel,
  };
}

const samples: Record<FeedKey, Row[]> = {
  businesses: [],
  marketplace: [],
  events: [],
  notices: [],
};

const navItems: { key: Section; icon: typeof Home }[] = [
  { key: "home", icon: Home },
  { key: "notices", icon: BellRing },
  { key: "businesses", icon: Store },
  { key: "marketplace", icon: ShoppingBasket },
  { key: "map", icon: MapPinned },
  { key: "events", icon: CalendarDays },
];

function strField(row: Row, key: string): string {
  const val = row[key];
  return typeof val === "string"
    ? val.trim()
    : val === undefined || val === null
      ? ""
      : String(val).trim();
}

function pickField(row: Row, keys: string[]): string {
  for (const key of keys) {
    const val = strField(row, key);
    if (val) return val;
  }
  return "";
}

function allRowText(row: Row): string {
  return Object.entries(row)
    .filter(([k]) => !k.startsWith("_"))
    .map(([, v]) =>
      typeof v === "string" || typeof v === "number" ? String(v) : "",
    )
    .join(" ")
    .toLocaleLowerCase();
}

function parseNumber(value: string) {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("27")) return digits;
  if (digits.startsWith("0")) return `27${digits.slice(1)}`;
  return digits;
}

function whatsappUrl(number: string, message?: string) {
  const normalized = parseNumber(number);
  return normalized
    ? `https://wa.me/${normalized}${message ? `?text=${encodeURIComponent(message)}` : ""}`
    : "";
}

function buildManageFormUrl(
  kind: "event" | "notice" | "marketplace",
  refCode: string,
  row: Row,
): string {
  const baseUrl = forms[kind];
  if (!baseUrl) return "";
  const cleanRef = refCode.trim();
  if (!cleanRef) return baseUrl;

  const params = new URLSearchParams();
  params.set("usp", "pp_url");

  const setIfPresent = (entryId: string, value: string) => {
    const clean = value.trim();
    if (clean) params.set(entryId, clean);
  };

  if (kind === "event") {
    setIfPresent(
      "entry.1740196440",
      "Dateer Bestaande Plasing op / Update Existing Post",
    );
    setIfPresent("entry.201768272", cleanRef);
    setIfPresent(
      "entry.380804905",
      pickField(row, [
        "Titel / Event or Notice Title",
        "Event / Notice Title",
        "Titel / Title",
        "Title",
      ]),
    );
    setIfPresent(
      "entry.1756760702",
      pickField(row, [
        "Tipe / Type",
        "Type",
        "Event Type",
        "Event / Notice Type",
        "Kategorie / Category",
        "Category",
      ]),
    );
    setIfPresent(
      "entry.1241006517",
      pickField(row, ["Date & Time", "Datum & Tyd"]),
    );
    setIfPresent(
      "entry.1201383890",
      pickField(row, ["Location / Plot Number", "Location", "Plot Number"]),
    );
    setIfPresent(
      "entry.801569661",
      pickField(row, ["Besonderhede / Details", "Details", "Boodskap / Message"]),
    );
    setIfPresent(
      "entry.1115233628",
      pickField(row, ["Contact WhatsApp Number", "WhatsApp Number"]),
    );
  } else if (kind === "notice") {
    setIfPresent("entry.218972804", "Update Existing Post");
    setIfPresent("entry.2023151400", cleanRef);
    setIfPresent(
      "entry.139352080",
      pickField(row, [
        "Titel / Event or Notice Title",
        "Notice Title",
        "Titel / Title",
        "Title",
      ]),
    );
    setIfPresent(
      "entry.387508339",
      pickField(row, ["Boodskap / Message", "Besonderhede / Details", "Details"]),
    );
    setIfPresent(
      "entry.1428682776",
      pickField(row, ["Tydsduur / Duration", "Duration", "Duration_Hours"]),
    );
  } else if (kind === "marketplace") {
    setIfPresent(
      "entry.848394411",
      "• Dateer Bestaande Advertensie op / Update Existing Listing",
    );
    setIfPresent("entry.921886984", cleanRef);
    setIfPresent(
      "entry.1638824533",
      pickField(row, ["Item Titel / Item Title", "Item Title", "Item_Title"]),
    );
    setIfPresent(
      "entry.1709794286",
      pickField(row, ["Kategorie / Category", "Category"]),
    );
    setIfPresent(
      "entry.334009701",
      pickField(row, ["Prys (R) / Price (R)", "Price (R)"]),
    );
    setIfPresent(
      "entry.688724825",
      pickField(row, ["Beskrywing / Description", "Description"]),
    );
    setIfPresent(
      "entry.1173239808",
      pickField(row, [
        "Plotnommer (Opsioneel) / Plot Number (Optional)",
        "Plot Number",
      ]),
    );
    setIfPresent(
      "entry.1110959078",
      pickField(row, [
        "Verkoper WhatsApp Nommer / Seller WhatsApp Number",
        "Seller WhatsApp Number",
      ]),
    );
  }

  const sep = baseUrl.includes("?") ? "&" : "?";
  return `${baseUrl}${sep}${params.toString()}`;
}

function localized(row: Row, lang: Lang, fallback = "") {
  const fields =
    lang === "af"
      ? [
          strField(row, "Details_AF"),
          strField(row, "Menu_AF"),
          strField(row, "Description_AF"),
          strField(row, "Beskrywing / Description"),
        ]
      : [
          strField(row, "Details_EN"),
          strField(row, "Description_EN"),
          strField(row, "Beskrywing / Description"),
        ];
  return fields.find(Boolean) || fallback;
}

function localizedDateTime(row: Row, lang: Lang) {
  const afVal = strField(row, "Date & Time_AF");
  const enVal = strField(row, "Date & Time");
  const value = lang === "af" ? afVal : enVal;
  if (value) return value;
  if (lang === "en") return enVal;
  return enVal
    .replace(/ Monday /gi, "Maandag")
    .replace(/ Tuesday /gi, "Dinsdag")
    .replace(/ Wednesday /gi, "Woensdag")
    .replace(/ Thursday /gi, "Donderdag")
    .replace(/ Friday /gi, "Vrydag")
    .replace(/ Saturday /gi, "Saterdag")
    .replace(/ Sunday /gi, "Sondag")
    .replace(/ Ongoing notice /gi, "Deurlopende kennisgewing");
}

function normalizeCategoryToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[/,|;+]+/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const ALL_CATEGORY_PAIR_MAP: {
  en: string;
  af: string;
  tokens: string[];
}[] = [
  {
    en: "Restaurant / Bar",
    af: "Restaurant / Kroeg",
    tokens: ["restaurant", "bar", "kroeg", "eetplek", "pub", "cafe", "bistro"],
  },
  {
    en: "Shops, Groceries & Gas",
    af: "Winkels, Kruideniers & Gas",
    tokens: [
      "shops groceries gas",
      "shops and groceries and gas",
      "winkels kruideniers en gas",
      "winkels kruideniers gas",
      "shops",
      "groceries",
      "winkels",
      "kruideniers",
      "gas",
    ],
  },
  {
    en: "Farm & Agricultural",
    af: "Plaas & Landbou",
    tokens: [
      "farm agricultural",
      "farm and agricultural",
      "plaas en landbou",
      "plaas landbou",
      "landbou",
    ],
  },
  {
    en: "Home & Maintenance",
    af: "Huis & Onderhoud",
    tokens: [
      "home maintenance",
      "home and maintenance",
      "huis en onderhoud",
      "huis onderhoud",
      "onderhoud",
    ],
  },
  {
    en: "Health & Pets",
    af: "Gesondheid & Troeteldiere",
    tokens: [
      "health pets",
      "health and pets",
      "gesondheid en troeteldiere",
      "gesondheid troeteldiere",
      "troeteldiere",
    ],
  },
  {
    en: "Other Services",
    af: "Ander Dienste",
    tokens: ["other services", "ander dienste", "dienste"],
  },
  {
    en: "Animals & Livestock",
    af: "Diere & Vee",
    tokens: ["animals livestock", "animals and livestock", "diere en vee", "diere vee", "vee"],
  },
  {
    en: "Farm & Equipment",
    af: "Boerdery & Toerusting",
    tokens: [
      "farm equipment",
      "farm and equipment",
      "boerdery en toerusting",
      "boerdery toerusting",
      "boerdery",
      "toerusting",
    ],
  },
  {
    en: "Household & Furniture",
    af: "Huisware & Meubels",
    tokens: [
      "household furniture",
      "household and furniture",
      "huisware en meubels",
      "huisware meubels",
      "huisware",
      "meubels",
    ],
  },
  {
    en: "Vehicles & Trailers",
    af: "Voertuie & Sleepwaens",
    tokens: [
      "vehicles trailers",
      "vehicles and trailers",
      "voertuie en sleepwaens",
      "voertuie sleepwaens",
      "voertuie",
      "sleepwaens",
    ],
  },
  {
    en: "Other",
    af: "Ander",
    tokens: ["other", "ander"],
  },
  {
    en: "Important Notice",
    af: "Belangrike Kennisgewing",
    tokens: ["important notice", "belangrike kennisgewing"],
  },
  {
    en: "Fire",
    af: "Veldbrand",
    tokens: ["fire", "veldbrand"],
  },
  {
    en: "Community Event",
    af: "Gemeenskapsgeleentheid",
    tokens: ["community event", "gemeenskapsgeleentheid"],
  },
  {
    en: "Lost & Found",
    af: "Verlore & Gevind",
    tokens: ["lost found", "lost and found", "verlore en gevind", "verlore gevind"],
  },
  {
    en: "Roads",
    af: "Paaie",
    tokens: ["roads", "paaie"],
  },
  {
    en: "Town Runs & Lifts",
    af: "Dorp-ritte & Saamry",
    tokens: ["town runs lifts", "town runs and lifts", "dorp ritte en saamry", "dorp ritte saamry", "saamry"],
  },
];

function formatSingleLangCategory(rawCat: unknown, lang: Lang): string {
  const raw =
    typeof rawCat === "string"
      ? rawCat.trim()
      : rawCat
        ? String(rawCat).trim()
        : "";
  if (!raw) return "";

  const canonical = resolveCanonicalCategory(raw);
  const localized = localizeCategory(canonical, lang);
  const normLocalized = normalizeCategoryToken(localized);
  const normRaw = normalizeCategoryToken(canonical);

  for (const pair of ALL_CATEGORY_PAIR_MAP) {
    const targetLabel = lang === "af" ? pair.af : pair.en;
    if (
      normLocalized === normalizeCategoryToken(pair.en) ||
      normLocalized === normalizeCategoryToken(pair.af) ||
      normRaw === normalizeCategoryToken(pair.en) ||
      normRaw === normalizeCategoryToken(pair.af)
    ) {
      return targetLabel;
    }
    if (
      pair.tokens.some(
        (tok) => normLocalized.includes(tok) || normRaw.includes(tok),
      )
    ) {
      return targetLabel;
    }
  }

  if (canonical.includes(" / ")) {
    const parts = canonical
      .split(" / ")
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      return lang === "af" ? parts[0] : parts[parts.length - 1];
    }
  }

  return localized || canonical;
}

function formatBusinessCategoryLabel(rawCat: unknown, lang: Lang): string {
  return formatSingleLangCategory(rawCat, lang);
}

function splitMultiCategories(raw: string): string[] {
  const clean = String(raw || "").trim();
  if (!clean) return [];
  return clean
    .split(/[,;|]+|\s+\+\s+/)
    .map((part) => resolveCanonicalCategory(part.trim()))
    .filter(Boolean);
}

function matchesCategoryFilter(
  rawCategory: string,
  selectedFilter: string,
  lang: Lang,
): boolean {
  if (!selectedFilter || selectedFilter === "All") return true;
  if (!rawCategory.trim()) return false;

  const targetEn = localizeCategory(selectedFilter, "en");
  const targetAf = localizeCategory(selectedFilter, "af");

  const resolvedRaw = resolveCanonicalCategory(rawCategory);
  const candidates = [
    resolvedRaw,
    rawCategory,
    ...splitMultiCategories(rawCategory),
    ...resolvedRaw.split("/").map((p) => p.trim()),
  ].filter(Boolean);

  for (const cand of candidates) {
    const resolvedCand = resolveCanonicalCategory(cand);
    const candEn = localizeCategory(resolvedCand, "en");
    const candAf = localizeCategory(resolvedCand, "af");

    if (
      categoryMatches(resolvedCand, selectedFilter) ||
      categoryMatches(resolvedCand, targetEn) ||
      categoryMatches(candEn, targetEn) ||
      resolvedCand.toLowerCase() === selectedFilter.toLowerCase() ||
      candEn.toLowerCase() === targetEn.toLowerCase() ||
      candAf.toLowerCase() === targetAf.toLowerCase() ||
      resolvedCand.toLowerCase() ===
        (lang === "af" ? targetAf : targetEn).toLowerCase()
    ) {
      return true;
    }

    const normCand = normalizeCategoryToken(candEn || resolvedCand);
    const normTarget = normalizeCategoryToken(targetEn || selectedFilter);
    if (
      normCand &&
      normTarget &&
      (normCand === normTarget ||
        normCand.includes(normTarget) ||
        normTarget.includes(normCand))
    ) {
      return true;
    }

    if (normTarget.includes("restaurant") || normTarget.includes("bar")) {
      if (
        /\b(restaurant|restaurants|bar|bars|pub|pubs|kroeg|eetplek|cafe|bistro|grill|diner|food|kos)\b/.test(
          normCand,
        )
      ) {
        return true;
      }
    }
  }

  return false;
}

function categoryName(value: unknown, lang: Lang) {
  return formatSingleLangCategory(value, lang);
}

function parsePlotNumber(raw: unknown): number | null {
  const clean =
    typeof raw === "string" ? raw.trim() : raw ? String(raw).trim() : "";
  if (!clean) return null;
  const match = clean.match(/(\d+)/);
  return match ? Number.parseInt(match[1], 10) : null;
}

function findPlotPolygonEntry(
  rawPlot: string | number | null | undefined,
): { key: string; entry: PlotPolygonRecord } | null {
  if (rawPlot === undefined || rawPlot === null) return null;
  const cleaned = String(rawPlot).replace(/^plot\s*/i, "").trim();
  if (!cleaned) return null;

  if (TYPED_PLOT_POLYGONS[cleaned]) {
    return { key: cleaned, entry: TYPED_PLOT_POLYGONS[cleaned] };
  }

  const num = cleaned.match(/\d+/)?.[0];
  if (num) {
    if (TYPED_PLOT_POLYGONS[num]) {
      return { key: num, entry: TYPED_PLOT_POLYGONS[num] };
    }
    for (const [key, entry] of Object.entries(TYPED_PLOT_POLYGONS)) {
      const parts = key.split("/").map((p) => p.trim());
      if (parts.includes(num)) {
        return { key, entry };
      }
    }
  }

  return null;
}

function getPolygonCenter(
  points: string,
  fallbackLabel?: readonly [number, number] | [number, number],
): { xPct: number; yPct: number } | null {
  const pairs = points
    .trim()
    .split(/\s+/)
    .map((pair) => {
      const [xStr, yStr] = pair.split(",");
      return { x: Number(xStr), y: Number(yStr) };
    })
    .filter((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y));

  if (!pairs.length) {
    if (!fallbackLabel) return null;
    return {
      xPct: (fallbackLabel[0] / MAP_SVG_WIDTH) * 100,
      yPct: (fallbackLabel[1] / MAP_SVG_HEIGHT) * 100,
    };
  }

  const avgX = pairs.reduce((sum, pt) => sum + pt.x, 0) / pairs.length;
  const avgY = pairs.reduce((sum, pt) => sum + pt.y, 0) / pairs.length;
  return {
    xPct: (avgX / MAP_SVG_WIDTH) * 100,
    yPct: (avgY / MAP_SVG_HEIGHT) * 100,
  };
}

const MAP_COORDS_CSV_URL =
  "https://docs.google.com/spreadsheets/d/1wUF-Edi_RtVVjZ6YLeh-QIa10dKwbLs7kW0RI4Slc20/gviz/tq?tqx=out:csv&sheet=MapCoords";

type GpsPoint = { lat: number; lng: number };
type SheetPlotCoords = {
  plotNumber: string;
  corners: GpsPoint[];
  center: GpsPoint;
  gate?: GpsPoint;
  colour?: string;
};

const DRAW_LAT0 = -24.95;
const DRAW_LON0 = 27.875;
const DRAW_THETA = (12.7 * Math.PI) / 180;

function gpsToMeters(pt: GpsPoint): { x: number; y: number } {
  const x =
    (pt.lng - DRAW_LON0) * 111320 * Math.cos((DRAW_LAT0 * Math.PI) / 180);
  const y = (pt.lat - DRAW_LAT0) * 110850;
  return { x, y };
}

const MAP_ORIGIN_MX = -750;
const MAP_ORIGIN_MY = 150;
const MAP_ORIGIN_SX = 442;
const MAP_ORIGIN_SY = 395;
const MAP_PX_PER_METER_X = 0.088;
const MAP_PX_PER_METER_Y = 0.088;

function metersToSvg(mx: number, my: number): { xSvg: number; ySvg: number } {
  const dx = mx - MAP_ORIGIN_MX;
  const dy = my - MAP_ORIGIN_MY;
  const cosT = Math.cos(DRAW_THETA);
  const sinT = Math.sin(DRAW_THETA);
  const rx = dx * cosT - dy * sinT;
  const ry = dx * sinT + dy * cosT;

  return {
    xSvg: MAP_ORIGIN_SX + rx * MAP_PX_PER_METER_X,
    ySvg: MAP_ORIGIN_SY - ry * MAP_PX_PER_METER_Y,
  };
}

function normalizeSheetColour(raw: string): string | undefined {
  const clean = String(raw || "").trim();
  if (!clean || clean.toUpperCase() === "N/A" || clean === "-") return undefined;
  return clean;
}

function parseLatLngPair(raw: string): GpsPoint | null {
  const clean = String(raw || "").trim();
  if (!clean || clean.toUpperCase() === "N/A") return null;
  const nums = clean.match(/-?\d+(?:\.\d+)?/g);
  if (!nums || nums.length < 2) return null;
  const lat = Number.parseFloat(nums[0]);
  const lng = Number.parseFloat(nums[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

function orderPolygonGpsPoints(pts: GpsPoint[]): GpsPoint[] {
  if (pts.length < 3) return pts;
  const meterPts = pts.map((p) => ({ p, m: gpsToMeters(p) }));
  const avgX = meterPts.reduce((s, item) => s + item.m.x, 0) / meterPts.length;
  const avgY = meterPts.reduce((s, item) => s + item.m.y, 0) / meterPts.length;
  const cosT = Math.cos(DRAW_THETA);
  const sinT = Math.sin(DRAW_THETA);

  return [...meterPts]
    .sort((a, b) => {
      const ax = (a.m.x - avgX) * cosT - (a.m.y - avgY) * sinT;
      const ay = (a.m.x - avgX) * sinT + (a.m.y - avgY) * cosT;
      const bx = (b.m.x - avgX) * cosT - (b.m.y - avgY) * sinT;
      const by = (b.m.x - avgX) * sinT + (b.m.y - avgY) * cosT;
      return Math.atan2(ay, ax) - Math.atan2(by, bx);
    })
    .map((item) => item.p);
}

function applyScriptPlotFixes(
  plotNum: number,
  corners: GpsPoint[],
): GpsPoint[] {
  let fixed = [...corners];

  if (plotNum === 301 || plotNum === 268) {
    fixed = fixed.map((c) =>
      Math.abs(c.lat - -24.934540140584566) < 1e-6 &&
      Math.abs(c.lng - 27.884913323275146) < 1e-6
        ? { lat: -24.936125, lng: 27.884913323275146 }
        : c,
    );
  }

  return orderPolygonGpsPoints(fixed);
}

function gpsToMapFraction(
  pt: GpsPoint,
  _bounds: typeof plotMapBounds,
): { xPct: number; yPct: number } {
  const m = gpsToMeters(pt);
  const { xSvg, ySvg } = metersToSvg(m.x, m.y);
  return {
    xPct: (xSvg / MAP_SVG_WIDTH) * 100,
    yPct: (ySvg / MAP_SVG_HEIGHT) * 100,
  };
}

async function loadMapCoords(): Promise<Record<string, SheetPlotCoords>> {
  const response = await fetch(MAP_COORDS_CSV_URL, {
    method: "GET",
    mode: "cors",
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const csv = await response.text();
  const parsed = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim().toLowerCase(),
    transform: (value) => value.trim(),
  });

  const out: Record<string, SheetPlotCoords> = {};
  for (const row of parsed.data) {
    const rawPlot =
      row["plot numbers"] || row["plot number"] || row["plot"] || "";
    const plotMatch = String(rawPlot).match(/(\d+)/);
    if (!plotMatch) continue;
    const plotKey = String(Number.parseInt(plotMatch[1], 10));

    const rawCorners = [
      parseLatLngPair(row["corner 1"] || ""),
      parseLatLngPair(row["corner 2"] || ""),
      parseLatLngPair(row["corner 3"] || ""),
      parseLatLngPair(row["corner 4"] || ""),
    ].filter((pt): pt is GpsPoint => pt !== null);

    const orderedCorners = applyScriptPlotFixes(
      Number.parseInt(plotMatch[1], 10),
      rawCorners,
    );

    const gate = parseLatLngPair(row["gate"] || "") || undefined;
    const colour = normalizeSheetColour(
      row["colour"] ||
        row["color"] ||
        row["category"] ||
        row["plot colour"] ||
        row["plot color"] ||
        "",
    );

    if (orderedCorners.length === 0 && !gate && !colour) continue;

    const refPoints =
      orderedCorners.length > 0 ? orderedCorners : gate ? [gate] : [];
    const center: GpsPoint = refPoints.length
      ? {
          lat: refPoints.reduce((s, p) => s + p.lat, 0) / refPoints.length,
          lng: refPoints.reduce((s, p) => s + p.lng, 0) / refPoints.length,
        }
      : { lat: DRAW_LAT0, lng: DRAW_LON0 };

    out[plotKey] = {
      plotNumber: plotKey,
      corners: orderedCorners,
      center,
      gate,
      colour,
    };
  }
  return out;
}

async function loadFeed(kind: FeedKey): Promise<Row[]> {
  const response = await fetch(feedUrls[kind], {
    method: "GET",
    mode: "cors",
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const csv = await response.text();
  const parsed = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim(),
    transform: (value) => value.trim(),
  });
  if (parsed.errors.length && !parsed.data.length)
    throw new Error(parsed.errors[0].message);
  const rows = parsed.data.filter((row) =>
    Object.values(row).some((value) => String(value || "").trim()),
  );
  return prepareFeedRows(kind, rows.length ? rows : samples[kind]);
}

function AppContent() {
  const [lang, setLang] = useState<Lang>("en");
  const [section, setSection] = useState<Section>(() => {
    if (typeof window !== "undefined") {
      const s = window.history.state?.section as Section | undefined;
      if (
        s &&
        [
          "home",
          "notices",
          "businesses",
          "marketplace",
          "map",
          "events",
        ].includes(s)
      ) {
        return s;
      }
    }
    return "home";
  });
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<
    Record<Exclude<FeedKey, "notices">, string>
  >({
    businesses: "All",
    marketplace: "All",
    events: "All",
  });
  const [feeds, setFeeds] = useState<Record<FeedKey, FeedState>>({
    businesses: { status: "loading", rows: [] },
    marketplace: { status: "loading", rows: [] },
    events: { status: "loading", rows: [] },
    notices: { status: "loading", rows: [] },
  });
  const [lightbox, setLightbox] = useState<{
    src: string;
    title: string;
  } | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState(1);
  const [selectedBusiness, setSelectedBusiness] = useState<Row | null>(null);
  const [selectedPlotBiz, setSelectedPlotBiz] = useState<{
    biz: Row;
    x: number;
    y: number;
  } | null>(null);
  const [mapView, setMapView] = useState({ scale: 1, x: 0, y: 0 });
  const [droppedPin, setDroppedPin] = useState<{
    xPct: number;
    yPct: number;
    coords: PlotMapPoint;
  } | null>(null);
  const [pickMode, setPickMode] = useState(false);
  const [pickedCorners, setPickedCorners] = useState<
    { x: number; y: number }[]
  >([]);
  const [plotSearchInput, setPlotSearchInput] = useState("");
  const [searchedPlot, setSearchedPlot] = useState<{
    plotNumber: string;
    biz?: Row;
    xPct?: number;
    yPct?: number;
    lat?: number;
    lng?: number;
    mapsUrl?: string;
  } | null>(null);
  const [plotSearchError, setPlotSearchError] = useState("");
  const [mapCoords, setMapCoords] = useState<Record<string, SheetPlotCoords>>(
    {},
  );
  const mapLayerRef = useRef<HTMLDivElement | null>(null);
  const pointerMap = useRef(new Map<number, { x: number; y: number }>());
  const panStart = useRef<{
    x: number;
    y: number;
    viewX: number;
    viewY: number;
    pinch?: number;
    scale?: number;
    moved?: boolean;
  } | null>(null);
  const t = text[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      lang === "af" ? "Kromdraai Gemeenskap" : "Kromdraai Community";
  }, [lang]);

  const fetchSection = useCallback(async (kind: FeedKey) => {
    setFeeds((current) => ({
      ...current,
      [kind]: { status: "loading", rows: current[kind].rows },
    }));
    try {
      const rows = await loadFeed(kind);
      setFeeds((current) => ({
        ...current,
        [kind]: { status: "ready", rows },
      }));
    } catch (error) {
      setFeeds((current) => ({
        ...current,
        [kind]: {
          status: "error",
          rows: [],
          error: error instanceof Error ? error.message : "Network error",
        },
      }));
    }
  }, []);

  useEffect(() => {
    (["businesses", "marketplace", "events", "notices"] as FeedKey[]).forEach(
      (kind) => void fetchSection(kind),
    );
    void loadMapCoords()
      .then((coords) => setMapCoords(coords))
      .catch(() => {
        // Keep fallback map behavior if MapCoords sheet is unavailable
      });
  }, [fetchSection]);

  useEffect(() => {
    if (!lightbox) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightbox(null);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [lightbox]);

  useEffect(() => {
    if (!selectedBusiness) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedBusiness(null);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [selectedBusiness]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.history.state?.section) {
      window.history.replaceState(
        { section: "home" },
        "",
        window.location.href,
      );
    }
    const onPopState = (event: PopStateEvent) => {
      if (lightbox) {
        setLightbox(null);
        return;
      }
      if (selectedBusiness) {
        setSelectedBusiness(null);
        return;
      }
      const prevSection = event.state?.section as Section | undefined;
      setSection(prevSection || "home");
      setQuery("");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [lightbox, selectedBusiness]);

  const visit = (to: Section) => {
    if (to !== section && typeof window !== "undefined") {
      window.history.pushState({ section: to }, "", window.location.href);
    }
    setSection(to);
    setQuery("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openImage = (src: string, title: string) => {
    setLightboxZoom(1);
    setLightbox({ src, title });
  };

  const zoomLightbox = (factor: number) => {
    setLightboxZoom((zoom) => Math.min(4, Math.max(1, zoom * factor)));
  };

  const visitFireEvents = () => {
    setFilters((current) => ({ ...current, events: "Fire" }));
    visit("events");
  };

  const isVisibleBusiness = (row: Row) => {
    const status = String(pickField(row, ["Status", "status"]) || "ACTIVE")
      .trim()
      .toUpperCase();
    const auth = String(pickField(row, ["Authorized", "authorized"]) || "YES")
      .trim()
      .toUpperCase();

    if (auth === "UNAUTHORIZED" || auth === "DUPLICATE") return false;
    if (
      [
        "DUPLICATE_REVIEW",
        "DUPLICATE",
        "REMOVED",
        "SUPERSEDED",
        "INACTIVE",
      ].includes(status)
    ) {
      return false;
    }
    return true;
  };

  const isActiveEventOrNotice = (row: Row) => {
    const status = String(pickField(row, ["Status", "status"]) || "ACTIVE")
      .trim()
      .toUpperCase();
    return !["REMOVED", "PROCESSED", "DELETED", "ARCHIVED"].includes(status);
  };

  const getBusinessTitle = (row: Row) =>
    (
      pickField(row, [
        "Besigheidsnaam / Business Name",
        "Business Name",
        "Business_Name",
        "Business_Name_AF",
      ]) || ""
    ).trim();

  const visibleRows = (kind: Exclude<FeedKey, "notices">) => {
    const term = query.trim().toLocaleLowerCase();
    const filter = section === "home" && term ? "All" : filters[kind];

    const filtered = feeds[kind].rows.filter((row) => {
      if (kind === "businesses" && !isVisibleBusiness(row)) return false;
      if (kind === "events" && !isActiveEventOrNotice(row)) return false;
      if (kind === "marketplace" && !isActiveMarketplaceListing(row)) return false;

      const category =
        kind === "events"
          ? pickField(row, [
              "Type",
              "Tipe / Type",
              "Event Type",
              "Event / Notice Type",
              "Kategorie / Category",
              "Category",
            ])
          : pickField(row, [
              "Kategorie / Category",
              "Category",
              "Kategorie",
            ]);

      const matchesFilter = matchesCategoryFilter(category, filter, lang);

      if (!matchesFilter || !term) return matchesFilter;
      return allRowText(row).includes(term);
    });

    if (kind === "businesses") {
      return [...filtered].sort((a, b) =>
        getBusinessTitle(a).localeCompare(getBusinessTitle(b), undefined, {
          sensitivity: "base",
        }),
      );
    }

    return filtered;
  };

  const visibleNotices = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return feeds.notices.rows.filter((row) => {
      if (!isActiveEventOrNotice(row)) return false;
      if (!term) return true;
      return allRowText(row).includes(term);
    });
  }, [feeds.notices.rows, query]);

  const resetMap = () => {
    setMapView({ scale: 1, x: 0, y: 0 });
    setDroppedPin(null);
    setSelectedPlotBiz(null);
  };

  const zoomMap = (factor: number) =>
    setMapView((view) => {
      const nextScale = Math.min(5, Math.max(1, view.scale * factor));
      return nextScale <= 1
        ? { scale: 1, x: 0, y: 0 }
        : { ...view, scale: nextScale };
    });

  const selectPlotByNumber = (plotNum: number, syncInput = false) => {
    const plotKey = String(plotNum);
    setPlotSearchError("");
    if (syncInput) {
      setPlotSearchInput(plotKey);
    }

    const matchingBusinesses = feeds.businesses.rows
      .filter(isVisibleBusiness)
      .filter((row) => {
        const rawPlot = pickField(row, [
          "Plotnommer / Plot Number",
          "Plot Number",
        ]);
        return parsePlotNumber(rawPlot) === plotNum;
      });
    const matchingBiz = matchingBusinesses[0];

    const bizMapsLink = matchingBiz
      ? pickField(matchingBiz, [
          "Google Maps Ligging Skakel / Google Maps Pin Link",
          "Google Maps Pin Link",
        ])
      : "";

    const bounds = KROMDRAAI_MAP_BOUNDS || plotMapBounds;
    const sheetPlot = mapCoords[plotKey];
    const polyMatch = findPlotPolygonEntry(plotKey);
    const polyCenter = polyMatch
      ? getPolygonCenter(polyMatch.entry.points, polyMatch.entry.label)
      : null;

    let lat: number | undefined;
    let lng: number | undefined;
    let pinXPct: number;
    let pinYPct: number;

    if (polyCenter) {
      const gps = interpolatePlotCoordinates(
        polyCenter.xPct / 100,
        polyCenter.yPct / 100,
        bounds,
      );
      lat = sheetPlot?.gate?.lat ?? gps.lat;
      lng = sheetPlot?.gate?.lng ?? gps.lng;
      pinXPct = polyCenter.xPct;
      pinYPct = polyCenter.yPct;
    } else if (sheetPlot) {
      const navTarget = sheetPlot.gate || sheetPlot.center;
      lat = navTarget.lat;
      lng = navTarget.lng;
      const pinPos = gpsToMapFraction(sheetPlot.center, bounds);
      pinXPct = pinPos.xPct;
      pinYPct = pinPos.yPct;
    } else {
      const gps = interpolatePlotCoordinates(0.5, 0.5, bounds);
      lat = gps.lat;
      lng = gps.lng;
      pinXPct = 50;
      pinYPct = 50;
    }

    const mapsUrl =
      (sheetPlot?.gate
        ? `https://www.google.com/maps/dir/?api=1&destination=${sheetPlot.gate.lat.toFixed(6)},${sheetPlot.gate.lng.toFixed(6)}`
        : "") ||
      bizMapsLink ||
      (lat !== undefined && lng !== undefined
        ? `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(6)},${lng.toFixed(6)}`
        : "");

    setSelectedPlotBiz(null);
    setSearchedPlot({
      plotNumber: polyMatch ? polyMatch.key : plotKey,
      biz: matchingBiz,
      xPct: pinXPct,
      yPct: pinYPct,
      lat,
      lng,
      mapsUrl,
    });

    if (lat !== undefined && lng !== undefined) {
      setDroppedPin({
        xPct: pinXPct,
        yPct: pinYPct,
        coords: {
          lat,
          lng,
        },
      });
    }
  };

  const handlePlotSearch = (rawQuery?: string) => {
    const sourceText = (rawQuery ?? plotSearchInput).trim();
    const match = sourceText.match(/(\d+)/);
    if (!match) {
      setSearchedPlot(null);
      setPlotSearchError(
        lang === "af"
          ? "Tik asseblief ’n erfnommer in (bv. 23 of 178)."
          : "Please enter a plot number (e.g., 23 or 178).",
      );
      return;
    }

    const plotNum = Number.parseInt(match[1], 10);
    selectPlotByNumber(plotNum, false);
  };

  const dropPinAtClientCoords = (clientX: number, clientY: number) => {
    const el = mapLayerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const xFraction = Math.min(
      1,
      Math.max(0, (clientX - rect.left) / rect.width),
    );
    const yFraction = Math.min(
      1,
      Math.max(0, (clientY - rect.top) / rect.height),
    );
    if (pickMode) {
      const svgX = Number((xFraction * MAP_SVG_WIDTH).toFixed(1));
      const svgY = Number((yFraction * MAP_SVG_HEIGHT).toFixed(1));
      setPickedCorners((prev) => [...prev, { x: svgX, y: svgY }]);
      return;
    }
    const coords = interpolatePlotCoordinates(
      xFraction,
      yFraction,
      KROMDRAAI_MAP_BOUNDS || plotMapBounds,
    );
    setDroppedPin({ xPct: xFraction * 100, yPct: yFraction * 100, coords });
  };

  const pointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (
      (event.target as HTMLElement).closest(
        'button, a, [data-plot-marker="true"]',
      )
    )
      return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerMap.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    if (pointerMap.current.size === 1) {
      panStart.current = {
        x: event.clientX,
        y: event.clientY,
        viewX: mapView.x,
        viewY: mapView.y,
        moved: false,
      };
    } else if (pointerMap.current.size === 2) {
      const points = [...pointerMap.current.values()];
      const distance = Math.hypot(
        points[0].x - points[1].x,
        points[0].y - points[1].y,
      );
      panStart.current = {
        x: (points[0].x + points[1].x) / 2,
        y: (points[0].y + points[1].y) / 2,
        viewX: mapView.x,
        viewY: mapView.y,
        pinch: distance,
        scale: mapView.scale,
        moved: true,
      };
    }
  };

  const pointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = panStart.current;
    if (!pointerMap.current.has(event.pointerId) || !start) return;
    pointerMap.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    const points = [...pointerMap.current.values()];
    if (points.length >= 2 && start.pinch) {
      const distance = Math.hypot(
        points[0].x - points[1].x,
        points[0].y - points[1].y,
      );
      const nextScale = Math.min(
        5,
        Math.max(1, ((start.scale || 1) * distance) / start.pinch),
      );
      setMapView((view) =>
        nextScale <= 1
          ? { scale: 1, x: 0, y: 0 }
          : { ...view, scale: nextScale },
      );
    } else {
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (Math.hypot(dx, dy) > 8) start.moved = true;
      if (start.moved && mapView.scale > 1) {
        const maxPan = 220 * (mapView.scale - 1);
        const clampedX = Math.min(maxPan, Math.max(-maxPan, start.viewX + dx));
        const clampedY = Math.min(maxPan, Math.max(-maxPan, start.viewY + dy));
        setMapView((view) => ({ ...view, x: clampedX, y: clampedY }));
      }
    }
  };

  const pointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = panStart.current;
    if (start && !start.moved && pointerMap.current.size === 1) {
      dropPinAtClientCoords(event.clientX, event.clientY);
    }
    pointerMap.current.delete(event.pointerId);
    panStart.current = null;
    if (pointerMap.current.size === 1) {
      const point = [...pointerMap.current.values()][0];
      panStart.current = {
        x: point.x,
        y: point.y,
        viewX: mapView.x,
        viewY: mapView.y,
        moved: true,
      };
    }
  };

  const renderHeader = () => (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-mark" aria-hidden="true">
            <Compass size={23} strokeWidth={1.8} />
          </div>
          <div className="brand-copy">
            <h1 data-testid="text-brand-title">
              {lang === "en" ? "Kromdraai Community" : "Kromdraai Gemeenskap"}
            </h1>
            <p data-testid="text-brand-subtitle">{t.subtitle}</p>
          </div>
          <nav
            className="header-nav"
            aria-label={lang === "en" ? "Main navigation" : "Hoofnavigasie"}
          >
            {navItems.map(({ key }) => (
              <button
                key={key}
                type="button"
                className={`nav-button ${section === key ? "active" : ""}`}
                onClick={() => visit(key)}
                data-testid={`nav-${key}`}
              >
                <span>{t[key]}</span>
              </button>
            ))}
          </nav>
          <button
            className="lang-toggle"
            type="button"
            onClick={() => setLang(lang === "en" ? "af" : "en")}
            aria-label={t.language}
            data-testid="button-language-toggle"
          >
            {lang === "en" ? (
              <>
                <strong>EN</strong> <span aria-hidden="true">|</span> AFR
              </>
            ) : (
              <>
                EN <span aria-hidden="true">|</span> <strong>AFR</strong>
              </>
            )}
          </button>
        </div>
      </header>
      <div
        className="emergency-bar"
        style={{ paddingTop: "10px", paddingBottom: "10px" }}
      >
        <div
          className="emergency-inner"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "stretch",
            gap: "8px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <AlertTriangle size={17} aria-hidden="true" />
            <strong>{t.emergency}</strong>
            <span className="urgent-copy">
              {lang === "en"
                ? "For urgent help, contact the community immediately."
                : "Kontak die gemeenskap onmiddellik vir dringende hulp."}
            </span>
            <a
              className="urgent-link"
              href={`tel:${emergencyPhone}`}
              data-testid="link-emergency-call"
            >
              <ArrowUpRight size={15} />
              {t.callEmergency}
            </a>
            <button
              className="urgent-link urgent-fire"
              type="button"
              onClick={visitFireEvents}
              data-testid="button-emergency-fire"
            >
              <Flame size={15} />
              {t.fireQuickJump}
            </button>
            {showWhatsAppSections && whatsappGroups.emergency && (
              <a
                className="urgent-link"
                href={whatsappGroups.emergency}
                target="_blank"
                rel="noreferrer"
                data-testid="link-emergency-whatsapp"
              >
                <MessageCircle size={15} />
                {t.emergencyWhatsApp}
              </a>
            )}
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "nowrap",
              alignItems: "center",
              gap: "6px",
              width: "100%",
            }}
          >
            {SNAKE_CATCHERS.map((catcher, index) => (
              <a
                key={index}
                className="urgent-link"
                href={`tel:${catcher.phone}`}
                style={{
                  flex: "1 1 0",
                  minWidth: 0,
                  justifyContent: "center",
                  padding: "6px 8px",
                  fontSize: "0.78rem",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
                data-testid={`link-snake-catcher-${index + 1}`}
              >
                <PhoneCall size={13} style={{ flexShrink: 0 }} />
                <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                  {lang === "af" ? catcher.labelAf : catcher.labelEn}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </>
  );

  // Business Logo is strictly 1 image
  const renderLogoThumb = (row: Row, title: string) => {
    const rawLogo = pickField(row, [
      "Logo_URL",
      "Direct_Image_URL",
      "Logo / Besigheidsfoto / Logo / Main Business Profile",
      "Upload Flyer or Menu Photo",
    ]);
    const src = splitImageUrls(rawLogo)[0] || "";
    const bizThumbStyle = {
      width: "68px",
      height: "68px",
      minWidth: "68px",
      maxWidth: "68px",
      maxHeight: "68px",
      objectFit: "cover" as const,
      borderRadius: "12px",
      flexShrink: 0,
    };

    if (!src)
      return (
        <div
          className="image-placeholder"
          style={bizThumbStyle}
          aria-label={t.imageFailed}
          data-testid={`image-fallback-${row._id}`}
        >
          <ImageIcon size={24} />
        </div>
      );

    return (
      <img
        className="listing-image"
        src={src}
        alt={title}
        loading="lazy"
        referrerPolicy="no-referrer"
        style={bizThumbStyle}
        onClick={(event) => {
          event.stopPropagation();
          setSelectedBusiness(row);
        }}
        onError={(event) => {
          const img = event.currentTarget;
          img.style.display = "none";
          const parent = img.parentElement;
          if (parent && !parent.querySelector(".image-placeholder")) {
            const fallback = document.createElement("div");
            fallback.className = "image-placeholder";
            fallback.style.width = "68px";
            fallback.style.height = "68px";
            fallback.style.minWidth = "68px";
            fallback.style.borderRadius = "12px";
            fallback.setAttribute("aria-label", t.imageFailed);
            fallback.innerHTML =
              '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>';
            parent.insertBefore(fallback, img);
          }
        }}
        data-testid={`image-listing-${row._id}`}
      />
    );
  };

  const renderBusinessCard = (row: Row) => {
    const cleanText = (val: string) =>
      val && !/^loading\.{0,3}$/i.test(val.trim()) ? val.trim() : "";

    const title =
      pickField(row, [
        "Besigheidsnaam / Business Name",
        "Business Name",
        "Business_Name",
        "Business_Name_AF",
      ]) || (lang === "en" ? "Local business" : "Plaaslike besigheid");

    const categoryRaw = pickField(row, ["Kategorie / Category", "Category"]);
    const plotRaw = pickField(row, ["Plotnommer / Plot Number", "Plot Number"]);
    const shortDescEn = cleanText(
      pickField(row, [
        "Details_EN",
        "Kort Beskrywing /  Short Description",
        "Kort Beskrywing / Short Description",
        "Short Description",
        "Kort Beskrywing",
      ]),
    );
    const shortDescAf = cleanText(
      pickField(row, ["Desc_AF", "Short_Description_AF", "Kort_Beskrywing_AF"]),
    );
    const shortDesc =
      lang === "af" ? shortDescAf || shortDescEn : shortDescEn || shortDescAf;

    const plotClean = plotRaw.replace(/^plot\s*/i, "");

    const rawCategoryList =
      splitMultiCategories(categoryRaw).length > 1
        ? splitMultiCategories(categoryRaw)
        : [categoryRaw];
    const uniqueCategoryLabels = Array.from(
      new Set(
        rawCategoryList
          .map((catItem) => formatBusinessCategoryLabel(catItem, lang))
          .filter(Boolean),
      ),
    );

    const details =
      shortDesc ||
      cleanText(localized(row, lang, "")) ||
      [
        uniqueCategoryLabels.join(" · "),
        plotClean ? `${t.plot} ${plotClean}` : "",
      ]
        .filter(Boolean)
        .join(" · ");

    const number = pickField(row, [
      "Primêre Kontaknommer / Primary Contact Number",
      "Sekondêre Kontaknommer / Secondary Contact Number",
      "Primary Contact Number",
      "WhatsApp Number",
    ]);
    const directions = pickField(row, [
      "Google Maps Ligging Skakel / Google Maps Pin Link",
      "Google Maps Pin Link",
    ]);
    const openProfile = () => setSelectedBusiness(row);

    return (
      <article
        className="listing-card business-card"
        key={row._id}
        tabIndex={0}
        aria-label={`${title} — ${lang === "af" ? "Sien profiel" : "View profile"}`}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a, button")) return;
          openProfile();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openProfile();
          }
        }}
        data-testid={`card-business-${row._id}`}
      >
        {renderLogoThumb(row, title)}
        <div className="listing-body">
          <div className="listing-title-row">
            <h3
              className="listing-title"
              data-testid={`text-business-name-${row._id}`}
            >
              {title}
            </h3>
            {row._sample && (
              <span className="sample-pill">{t.samplePreview}</span>
            )}
          </div>
          <div className="listing-meta">
            {uniqueCategoryLabels.map((catLabel, i) => (
              <span className="category-pill" key={`${catLabel}-${i}`}>
                {catLabel}
              </span>
            ))}
            {plotClean && (
              <span>
                <MapPin size={12} /> {t.plot} {plotClean}
              </span>
            )}
          </div>
          <p className="listing-detail">{details}</p>
          <div className="listing-actions">
            {number && (
              <a
                className="button-primary"
                href={whatsappUrl(number)}
                target="_blank"
                rel="noreferrer"
                data-testid={`link-business-whatsapp-${row._id}`}
              >
                <MessageCircle size={15} />
                {t.businessWhatsApp}
              </a>
            )}
            {directions && (
              <a
                className="text-link"
                href={directions}
                target="_blank"
                rel="noreferrer"
                data-testid={`link-business-directions-${row._id}`}
              >
                <MapPinned size={14} /> {t.directions}
              </a>
            )}
            <button
              className="text-link profile-open-link"
              type="button"
              onClick={openProfile}
              data-testid={`button-business-profile-${row._id}`}
            >
              {lang === "af" ? "Sien profiel" : "View profile"}{" "}
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </article>
    );
  };

  const renderMarketCard = (row: Row) => {
    const title =
      lang === "af"
        ? strField(row, "Titel_AF") ||
          strField(row, "Title_AF") ||
          strField(row, "Item Title_AF") ||
          strField(row, "Item Titel / Item Title_AF") ||
          pickField(row, ["Item Titel / Item Title", "Item Title", "Item_Title"]) ||
          "Markitem"
        : strField(row, "Titel_EN") ||
          strField(row, "Title_EN") ||
          strField(row, "Item Title_EN") ||
          strField(row, "Item_Title_EN") ||
          pickField(row, ["Item Titel / Item Title", "Item Title", "Item_Title"]) ||
          "Marketplace item";
    const isSold = strField(row, "Status").toUpperCase() === "SOLD";
    const description = localized(
      row,
      lang,
      lang === "af"
        ? t.noDescription
        : pickField(row, ["Beskrywing / Description", "Description"]) ||
            t.noDescription,
    );
    const message = t.stillAvailable.replace("{item}", title);
    const sellerNumber = pickField(row, [
      "Verkoper WhatsApp Nommer / Seller WhatsApp Number",
      "Seller WhatsApp Number",
    ]);
    const contact = whatsappUrl(sellerNumber, message);
    const rawPrice =
      lang === "af"
        ? strField(row, "Price_AF") ||
          pickField(row, ["Prys (R) / Price (R)", "Price (R)"])
        : pickField(row, ["Prys (R) / Price (R)", "Price (R)"]);
    const rawPlot = pickField(row, [
      "Plotnommer (Opsioneel) / Plot Number (Optional)",
      "Plot Number",
    ]);
    const plotClean = rawPlot.replace(/^plot\s*/i, "");
    const refCode = strField(row, "Generated_Ref");
    const rawCategory = pickField(row, ["Kategorie / Category", "Category"]);
    const rawImages = pickField(row, [
      "Direct_Image_URL",
      "Upload Photo",
      "Foto",
      "Photo",
    ]);

    return (
      <article
        className={`listing-card ${isSold ? "sold" : ""}`}
        key={row._id}
        data-testid={`card-marketplace-${row._id}`}
      >
        <PhotoGallery
          rawUrls={rawImages}
          title={title}
          onOpenImage={openImage}
          compact
        />
        <div className="listing-body">
          <div className="listing-title-row">
            <h3
              className="listing-title"
              data-testid={`text-item-title-${row._id}`}
            >
              {title}
            </h3>
            {isSold && <span className="sold-badge">{t.sold}</span>}
            {row._sample && !isSold && (
              <span className="sample-pill">{t.samplePreview}</span>
            )}
          </div>
          {rawPrice && (
            <strong
              className="market-price"
              data-testid={`text-market-price-${row._id}`}
            >
              {formatRandPrice(rawPrice, lang)}
            </strong>
          )}
          {refCode && (
            <span
              className="reference-badge"
              data-testid={`badge-market-reference-${row._id}`}
            >
              {t.reference}: {refCode}
            </span>
          )}
          <div className="listing-meta">
            <span className="category-pill">
              {categoryName(rawCategory, lang)}
            </span>
            {plotClean && (
              <span>
                <MapPin size={12} /> {t.plot} {plotClean}
              </span>
            )}
          </div>
          <p className="listing-detail">{description}</p>
          <div className="listing-actions">
            {!isSold && contact && (
              <a
                className="button-primary"
                href={contact}
                target="_blank"
                rel="noreferrer"
                data-testid={`link-market-contact-${row._id}`}
              >
                <MessageCircle size={15} />
                {t.messageSeller}
              </a>
            )}
            {!isSold && !contact && (
              <span className="listing-detail">{t.noContact}</span>
            )}
            {!isSold && (
              <a
                className="text-link"
                href={buildManageFormUrl("marketplace", refCode, row)}
                target="_blank"
                rel="noreferrer"
                data-testid={`link-mark-sold-${row._id}`}
              >
                {t.markSold}
              </a>
            )}
          </div>
        </div>
      </article>
    );
  };

  const renderEventOrNoticeCard = (row: Row, kind: "events" | "notices") => {
    const title =
      (lang === "af" &&
        (strField(row, "Titel / Event or Notice Title_AF") ||
          strField(row, "Event / Notice Title_AF") ||
          strField(row, "Notice Title_AF"))) ||
      pickField(row, [
        "Titel / Event or Notice Title",
        "Event / Notice Title",
        "Notice Title",
        "Titel / Title",
        "Title",
      ]) ||
      (lang === "en" ? "Community update" : "Gemeenskapsnuus");
    const refCode = strField(row, "Generated_Ref");
    const manageFormUrl = buildManageFormUrl(
      kind === "notices" ? "notice" : "event",
      refCode,
      row,
    );
    const manageLabel =
      lang === "af"
        ? "Dateer plasing op / Verwyder plasing"
        : "Update / Remove Post";
    const location =
      lang === "af"
        ? strField(row, "Location / Plot Number_AF") ||
          strField(row, "Location / Plot Number")
        : strField(row, "Location / Plot Number");
    const contact = whatsappUrl(strField(row, "Contact WhatsApp Number"));
    const detail = localized(
      row,
      lang,
      lang === "af"
        ? t.noDescription
        : strField(row, "Details") || t.noDescription,
    );
    const dateTime =
      localizedDateTime(row, lang) || strField(row, "Duration_Hours");
    const important24h = isImportantNotice24h(row);
    const typeLabel = strField(row, "Type");
    const rawImages = pickField(row, [
      "Direct_Image_URL",
      "Upload",
      "Plakkaat",
      "Poster",
      "Photo",
    ]);

    return (
      <article
        className={`listing-card ${important24h ? "important-notice-24h" : ""}`}
        key={row._id}
        data-testid={`card-${kind}-${row._id}`}
      >
        <PhotoGallery
          rawUrls={rawImages}
          title={title}
          onOpenImage={openImage}
        />
        <div className="listing-body">
          <div className="listing-title-row">
            <h3
              className="listing-title"
              data-testid={`text-${kind}-title-${row._id}`}
            >
              {title}
            </h3>
            {important24h && (
              <span
                className="sold-badge"
                data-testid={`badge-important-24h-${row._id}`}
              >
                {t.important24hBadge}
              </span>
            )}
            {row._sample && (
              <span className="sample-pill">{t.samplePreview}</span>
            )}
          </div>
          {refCode && (
            <span
              className="reference-badge"
              data-testid={`badge-${kind}-reference-${row._id}`}
            >
              {t.reference}: {refCode}
            </span>
          )}
          <div className="listing-meta">
            {typeLabel && (
              <span className="category-pill">
                {categoryName(typeLabel, lang)}
              </span>
            )}
            {dateTime && (
              <span className="event-date">
                <Clock3 size={12} /> {dateTime}
              </span>
            )}
          </div>
          {location && (
            <div className="listing-meta">
              <MapPin size={13} />{" "}
              <span>
                {t.location}: {location}
              </span>
            </div>
          )}
          <p className="listing-detail">{detail}</p>
          <div className="listing-actions">
            {contact && (
              <a
                className="button-primary"
                href={contact}
                target="_blank"
                rel="noreferrer"
                data-testid={`link-${kind}-contact-${row._id}`}
              >
                <MessageCircle size={15} />
                {t.contact}
              </a>
            )}
            {manageFormUrl && (
              <a
                className="text-link"
                href={manageFormUrl}
                target="_blank"
                rel="noreferrer"
                data-testid={`link-manage-${kind}-${row._id}`}
              >
                {manageLabel}
              </a>
            )}
          </div>
        </div>
      </article>
    );
  };

  const stateFor = (
    kind: FeedKey,
    rows: Row[],
    card: (row: Row) => ReactNode,
  ) => {
    const state = feeds[kind];
    if (state.status === "loading" && !state.rows.length)
      return (
        <div className="listing-grid" aria-label={t.loading}>
          <div className="skeleton" />
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      );
    if (state.status === "error")
      return (
        <div
          className="error-state"
          role="alert"
          data-testid={`status-feed-error-${kind}`}
        >
          <CircleHelp size={25} />
          <h3>{t.feedError}</h3>
          <p>{t.feedErrorHint}</p>
          <button
            className="button-secondary"
            onClick={() => void fetchSection(kind)}
            data-testid={`button-retry-${kind}`}
          >
            {t.retry}
          </button>
        </div>
      );
    if (!rows.length)
      return (
        <div className="empty-state" data-testid={`status-empty-${kind}`}>
          <Info size={25} />
          <h3>{t.emptyFeed}</h3>
        </div>
      );
    return <div className="listing-grid">{rows.map(card)}</div>;
  };

  const renderFilters = (kind: Exclude<FeedKey, "notices">) => (
    <div
      className="filter-row"
      role="group"
      aria-label={
        lang === "en" ? "Filter by category" : "Filter volgens kategorie"
      }
    >
      {categoryFilters[kind].map((filter) => (
        <button
          type="button"
          className={`filter-chip ${filter === "Fire" ? "event-chip-fire" : filter === "Roads" ? "event-chip-roads" : ""} ${filters[kind] === filter ? "selected" : ""}`}
          onClick={() => setFilters((old) => ({ ...old, [kind]: filter }))}
          key={filter}
          data-testid={`filter-${kind}-${filter.toLowerCase().replace(/[^a-z]+/g, "-")}`}
        >
          {filter === "Fire" ? (
            <Flame size={14} />
          ) : filter === "Roads" ? (
            <RouteIcon size={14} />
          ) : filter === "Town Runs & Lifts" ? (
            <Car size={14} />
          ) : null}
          {filter === "All" ? t.all : formatSingleLangCategory(filter, lang)}
        </button>
      ))}
    </div>
  );

  const sectionContent = (
    kind: Exclude<FeedKey, "notices">,
    intro: string,
    cta: string,
    form: string,
    card: (row: Row) => ReactNode,
  ) => (
    <section className="section-panel" key={kind}>
      <div className="section-head">
        <div>
          <span className="eyebrow">{t.notice}</span>
          <h2>{t[kind]}</h2>
          <p>{intro}</p>
        </div>
        <a
          className="button-primary"
          href={form}
          target="_blank"
          rel="noreferrer"
          data-testid={`link-form-${kind}`}
        >
          <Plus size={16} />
          {cta}
        </a>
      </div>
      {renderFilters(kind)}
      {stateFor(kind, visibleRows(kind), card)}
    </section>
  );

  const parseNoticeDate = (row: Row): number => {
    const raw =
      strField(row, "Timestamp") ||
      strField(row, "timestamp") ||
      strField(row, "Created_At") ||
      strField(row, "Date") ||
      "";

    const parsed = Date.parse(raw);
    if (!Number.isNaN(parsed)) return parsed;

    // Fallback for DD/MM/YYYY HH:mm:ss strings if Date.parse rejects them
    const match = raw.match(
      /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/,
    );
    if (match) {
      const day = Number(match[1]);
      const month = Number(match[2]) - 1;
      const year = Number(match[3]);
      const hour = Number(match[4] || 0);
      const minute = Number(match[5] || 0);
      const second = Number(match[6] || 0);
      return new Date(year, month, day, hour, minute, second).getTime();
    }

    return 0;
  };

  const sortNoticesNewestFirst = (rows: Row[]) =>
    [...rows].sort((a, b) => parseNoticeDate(b) - parseNoticeDate(a));

  const renderNoticesSection = () => {
    const sortedVisibleNotices = sortNoticesNewestFirst(visibleNotices);

    return (
      <section className="section-panel" key="notices">
        <div className="section-head">
          <div>
            <span className="eyebrow">{t.notice}</span>
            <h2>{t.noticesFull}</h2>
            <p>{t.noticeIntro}</p>
          </div>
          <a
            className="button-primary"
            href={forms.notice}
            target="_blank"
            rel="noreferrer"
            data-testid="link-form-notices"
          >
            <Plus size={16} />
            {t.postNotice}
          </a>
        </div>
        {stateFor("notices", sortedVisibleNotices, (row) =>
          renderEventOrNoticeCard(row, "notices"),
        )}
      </section>
    );
  };

  const searchResults = useMemo(
    () => ({
      businesses: visibleRows("businesses"),
      marketplace: visibleRows("marketplace"),
      events: visibleRows("events"),
      notices: sortNoticesNewestFirst(visibleNotices),
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }),
    [feeds, query, filters, section, visibleNotices],
  );

  const renderHome = () => {
    const shortcuts = [
      {
        label: t.noticeShortcut,
        icon: BellRing,
        section: "notices" as Section,
      },
      { label: t.businesses, icon: Store, section: "businesses" as Section },
      {
        label: t.marketplace,
        icon: ShoppingBasket,
        section: "marketplace" as Section,
      },
      {
        label: t.animals,
        icon: PawPrint,
        section: "marketplace" as Section,
        filter: "Animals & Livestock",
      },
      { label: t.mapShortcut, icon: MapPinned, section: "map" as Section },
      { label: t.events, icon: CalendarDays, section: "events" as Section },
    ];
    const hasQuery = query.trim().length > 0;
    const totalSearchCount =
      searchResults.businesses.length +
      searchResults.marketplace.length +
      searchResults.events.length +
      searchResults.notices.length;

    return (
      <div className="section-panel">
        {!hasQuery && (
          <section className="hero">
            <div className="hero-content">
              <span className="eyebrow">{t.heroEyebrow}</span>
              <h2>{t.heroTitle}</h2>
              <p>{t.heroCopy}</p>
              <div className="hero-actions">
                <button
                  className="button-primary"
                  onClick={() => visit("businesses")}
                  data-testid="button-home-businesses"
                >
                  <Store size={16} />
                  {t.browseBusinesses}
                </button>
                <button
                  className="button-secondary"
                  onClick={() => visit("marketplace")}
                  data-testid="button-home-marketplace"
                >
                  <ShoppingBasket size={16} />
                  {t.browseMarket}
                </button>
              </div>
            </div>
          </section>
        )}
        <label className="search-panel">
          <Search size={19} color="#68806a" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.search}
            data-testid="input-global-search"
          />
          {query && (
            <button
              className="icon-button"
              type="button"
              onClick={() => setQuery("")}
              aria-label={t.clearSearch}
              data-testid="button-clear-search"
            >
              <X size={16} />
            </button>
          )}
        </label>
        {!hasQuery && <WeatherCard lang={lang} onFireClick={visitFireEvents} />}
        {hasQuery ? (
          <section>
            <div className="section-head">
              <div>
                <span className="eyebrow">{t.search}</span>
                <h2>{t.results}</h2>
              </div>
              <span className="listing-meta">
                {totalSearchCount} {t.count}
              </span>
            </div>
            {feeds.businesses.status === "loading" ||
            feeds.marketplace.status === "loading" ||
            feeds.events.status === "loading" ||
            feeds.notices.status === "loading" ? (
              <p className="empty-state">{t.loading}</p>
            ) : totalSearchCount === 0 ? (
              <div className="empty-state">
                <Search size={25} />
                <h3>{t.noResults}</h3>
                <p>{t.noResultsCopy}</p>
                <button
                  className="button-secondary"
                  onClick={() => setQuery("")}
                  data-testid="button-reset-search"
                >
                  {t.browseSections}
                </button>
              </div>
            ) : (
              <div className="search-groups">
                {searchResults.notices.length > 0 && (
                  <>
                    <div className="section-head">
                      <h2>{t.noticesFull}</h2>
                      <button
                        className="text-link"
                        onClick={() => visit("notices")}
                        data-testid="button-see-notices"
                      >
                        {t.browseSections} <ChevronRight size={14} />
                      </button>
                    </div>
                    <div className="listing-grid">
                      {searchResults.notices.map((r) =>
                        renderEventOrNoticeCard(r, "notices"),
                      )}
                    </div>
                  </>
                )}
                {searchResults.businesses.length > 0 && (
                  <>
                    <div className="section-head">
                      <h2>{t.businesses}</h2>
                      <button
                        className="text-link"
                        onClick={() => visit("businesses")}
                        data-testid="button-see-businesses"
                      >
                        {t.browseSections} <ChevronRight size={14} />
                      </button>
                    </div>
                    <div className="listing-grid">
                      {searchResults.businesses.map(renderBusinessCard)}
                    </div>
                  </>
                )}
                {searchResults.marketplace.length > 0 && (
                  <>
                    <div className="section-head">
                      <h2>{t.marketplace}</h2>
                      <button
                        className="text-link"
                        onClick={() => visit("marketplace")}
                        data-testid="button-see-marketplace"
                      >
                        {t.browseSections} <ChevronRight size={14} />
                      </button>
                    </div>
                    <div className="listing-grid">
                      {searchResults.marketplace.map(renderMarketCard)}
                    </div>
                  </>
                )}
                {searchResults.events.length > 0 && (
                  <>
                    <div className="section-head">
                      <h2>{t.events}</h2>
                      <button
                        className="text-link"
                        onClick={() => visit("events")}
                        data-testid="button-see-events"
                      >
                        {t.browseSections} <ChevronRight size={14} />
                      </button>
                    </div>
                    <div className="listing-grid">
                      {searchResults.events.map((r) =>
                        renderEventOrNoticeCard(r, "events"),
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </section>
        ) : (
          <>
            <section>
              <div className="section-head">
                <div>
                  <span className="eyebrow">{t.quickLinks}</span>
                  <h2>{t.shortcutsCopy}</h2>
                </div>
              </div>
              <div className="shortcut-grid">
                {shortcuts.map(
                  ({ label, icon: Icon, section: target, filter }, index) => (
                    <button
                      key={label}
                      className="shortcut"
                      onClick={() => {
                        if (target === "marketplace")
                          setFilters((old) => ({
                            ...old,
                            marketplace: filter || "All",
                          }));
                        if (target === "businesses")
                          setFilters((old) => ({
                            ...old,
                            businesses: filter || "All",
                          }));
                        visit(target);
                      }}
                      data-testid={`shortcut-${index}`}
                    >
                      <Icon className="shortcut-icon" size={21} />
                      <span>{label}</span>
                      <ChevronRight size={15} />
                    </button>
                  ),
                )}
              </div>
            </section>

            <section data-testid="home-notice-board">
              <div className="section-head">
                <div>
                  <span className="eyebrow">{t.notice}</span>
                  <h2>{t.noticesFull}</h2>
                  <p>{t.noticeIntro}</p>
                </div>
                <button
                  className="text-link"
                  onClick={() => visit("notices")}
                  data-testid="button-home-notices"
                >
                  {t.noticesFull} <ChevronRight size={15} />
                </button>
              </div>
              {stateFor(
                "notices",
                sortNoticesNewestFirst(feeds.notices.rows).slice(0, 3),
                (row) => renderEventOrNoticeCard(row, "notices"),
              )}
            </section>

            <section>
              <div className="section-head">
                <div>
                  <span className="eyebrow">{t.browseSections}</span>
                  <h2>{t.events}</h2>
                </div>
                <button
                  className="text-link"
                  onClick={() => visit("events")}
                  data-testid="button-home-events"
                >
                  {t.events} <ChevronRight size={15} />
                </button>
              </div>
              {stateFor("events", feeds.events.rows.slice(0, 2), (row) =>
                renderEventOrNoticeCard(row, "events"),
              )}
            </section>
          </>
        )}
      </div>
    );
  };

  const renderMap = () => {
    const showEditMap =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("editMap") === "1";

    const bizList = feeds.businesses.rows.filter(isVisibleBusiness);

    const plottedBusinesses = bizList.map((biz, idx) => {
      const rawCat = pickField(biz, ["Kategorie / Category", "Category"]);
      const plotRaw = pickField(biz, [
        "Plotnommer / Plot Number",
        "Plot Number",
      ]);
      const plotNum = parsePlotNumber(plotRaw);
      const polyMatch = findPlotPolygonEntry(plotRaw);
      const sheetPlot =
        plotNum !== null ? mapCoords[String(plotNum)] : undefined;
      const palette = resolvePlotPalette(
        sheetPlot?.colour,
        rawCat,
        t.businesses,
      );
      return { biz, idx, plotRaw, plotNum, polyMatch, sheetPlot, palette };
    });

    const pinnedBusinesses = bizList.filter((row) =>
      Boolean(
        pickField(row, [
          "Google Maps Ligging Skakel / Google Maps Pin Link",
          "Google Maps Pin Link",
        ]),
      ),
    );

    return (
      <section className="section-panel">
        <div className="section-head">
          <div>
            <span className="eyebrow">{t.map}</span>
            <h2>{t.agriculturalArea}</h2>
            <p>{t.mapIntro}</p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handlePlotSearch();
          }}
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "12px",
            alignItems: "center",
          }}
          data-testid="form-plot-search"
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              flex: "1 1 220px",
              padding: "8px 12px",
              borderRadius: "12px",
              border: "1px solid #cddbcf",
              background: "#ffffff",
            }}
          >
            <Search size={17} color="#2d5a3c" />
            <input
              type="text"
              inputMode="numeric"
              value={plotSearchInput}
              onChange={(e) => setPlotSearchInput(e.target.value)}
              placeholder={
                lang === "af"
                  ? "Soek erfnommer (bv. 23, 178)..."
                  : "Search plot number (e.g., 23, 178)..."
              }
              aria-label={
                lang === "af" ? "Soek erfnommer" : "Search plot number"
              }
              style={{
                border: "none",
                outline: "none",
                width: "100%",
                background: "transparent",
                fontSize: "0.95rem",
              }}
              data-testid="input-plot-search"
            />
            {plotSearchInput && (
              <button
                type="button"
                className="icon-button"
                onClick={() => {
                  setPlotSearchInput("");
                  setSearchedPlot(null);
                  setPlotSearchError("");
                  setDroppedPin(null);
                }}
                aria-label={t.clearSearch}
              >
                <X size={15} />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="button-primary"
            data-testid="button-plot-search"
          >
            <Search size={15} />
            {lang === "af" ? "Soek erf" : "Find Plot"}
          </button>
        </form>

        {plotSearchError && (
          <p
            style={{
              color: "#b91c1c",
              fontSize: "0.88rem",
              marginBottom: "10px",
            }}
          >
            {plotSearchError}
          </p>
        )}

        {searchedPlot && (
          <div
            style={{
              padding: "12px 16px",
              marginBottom: "12px",
              borderRadius: "12px",
              background: "#f2f7f3",
              border: "1.5px solid #2d5a3c",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
            }}
            data-testid="card-searched-plot-result"
          >
            <div>
              <strong style={{ display: "block", color: "#18261c" }}>
                {t.plot} {searchedPlot.plotNumber}
                {searchedPlot.biz
                  ? ` — ${pickField(searchedPlot.biz, [
                      "Besigheidsnaam / Business Name",
                      "Business Name",
                    ])}`
                  : ""}
              </strong>
              <span className="listing-meta" style={{ fontSize: "0.82rem" }}>
                {searchedPlot.xPct !== undefined &&
                searchedPlot.yPct !== undefined
                  ? lang === "af"
                    ? "Pin op kaart geplaas — gebruik Google Maps vir roete"
                    : "Pin placed on map — use Google Maps for directions"
                  : lang === "af"
                    ? "Geskatte ligging vir roete"
                    : "Using estimated coordinates for directions"}
              </span>
            </div>
            <div className="listing-actions" style={{ margin: 0 }}>
              {searchedPlot.mapsUrl && (
                <a
                  className="button-primary"
                  href={searchedPlot.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  data-testid="link-searched-plot-directions"
                >
                  <Navigation size={15} />
                  {t.navigateGoogleMaps}
                </a>
              )}
              {searchedPlot.biz && (
                <button
                  className="button-secondary"
                  type="button"
                  onClick={() => setSelectedBusiness(searchedPlot.biz!)}
                >
                  {lang === "af" ? "Sien profiel" : "View profile"}
                </button>
              )}
            </div>
          </div>
        )}

        <div
          className="filter-row"
          style={{ marginBottom: "12px", alignItems: "center" }}
          aria-label="Business plot color legend"
        >
          {Object.entries(plotCategoryColors).map(([catKey, info]) => (
            <span
              key={catKey}
              className="filter-chip"
              style={{ cursor: "default", gap: "8px" }}
            >
              <span
                style={{
                  width: "12px",
                  height: "12px",
                  borderRadius: "3px",
                  background: info.fill,
                  opacity: 0.75,
                  border: `1.5px solid ${info.stroke}`,
                  display: "inline-block",
                }}
              />
              <span>{formatBusinessCategoryLabel(catKey, lang)}</span>
            </span>
          ))}
          {showEditMap && (
            <button
              type="button"
              className={`filter-chip ${pickMode ? "selected" : ""}`}
              onClick={() => {
                setPickMode((prev) => !prev);
                setPickedCorners([]);
              }}
              data-testid="button-toggle-polygon-picker"
            >
              {pickMode
                ? lang === "af"
                  ? "Klaar met hoeke kies"
                  : "Done picking corners"
                : lang === "af"
                  ? "Kies erf-hoeke"
                  : "Pick plot corners"}
            </button>
          )}
        </div>

        {showEditMap && pickMode && (
          <div
            style={{
              padding: "10px 14px",
              marginBottom: "12px",
              borderRadius: "10px",
              background: "#eff6ff",
              border: "1.5px solid #2563eb",
              fontSize: "0.85rem",
              color: "#1e3a8a",
            }}
          >
            <strong>
              {lang === "af"
                ? "Tik op die hoeke van ’n erf op die kaart:"
                : "Tap around the corners of a plot on the map:"}
            </strong>{" "}
            <code>
              {pickedCorners.length
                ? `"${pickedCorners.map((c) => `${c.x},${c.y}`).join(" ")}"`
                : lang === "af"
                  ? "Nog geen hoeke gekies nie"
                  : "No corners tapped yet"}
            </code>
            {pickedCorners.length > 0 && (
              <button
                type="button"
                className="button-secondary"
                style={{ marginLeft: "10px", padding: "4px 10px" }}
                onClick={() => setPickedCorners([])}
              >
                {lang === "af" ? "Vee uit" : "Clear"}
              </button>
            )}
          </div>
        )}

        <div className="map-frame">
          <div className="map-toolbar">
            <span className="listing-meta">
              <MapPinned size={16} /> {t.tapMapHint}
            </span>
            <div className="map-tools">
              <button
                className="icon-button"
                type="button"
                onClick={() => zoomMap(1.25)}
                aria-label={t.zoomIn}
                title={t.zoomIn}
                data-testid="button-map-zoom-in"
              >
                <Plus size={17} />
              </button>
              <button
                className="icon-button"
                type="button"
                onClick={() => zoomMap(0.8)}
                disabled={mapView.scale <= 1}
                aria-label={t.zoomOut}
                title={t.zoomOut}
                data-testid="button-map-zoom-out"
              >
                <Minus size={17} />
              </button>
              <button
                className="icon-button"
                type="button"
                onClick={resetMap}
                aria-label={t.resetMap}
                title={t.resetMap}
                data-testid="button-map-reset"
              >
                <Compass size={16} />
              </button>
              {plotMapPath && (
                <button
                  className="icon-button"
                  type="button"
                  onClick={() => openImage(plotMapPath, t.agriculturalArea)}
                  aria-label={t.openMap}
                  title={t.openMap}
                  data-testid="button-map-open"
                >
                  <ZoomIn size={17} />
                </button>
              )}
            </div>
          </div>

          {droppedPin && (
            <div
              style={{
                padding: "12px 16px",
                background: "#f2f7f3",
                borderBottom: "2px solid #2d5a3c",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "10px",
              }}
              data-testid="card-map-directions"
            >
              <div>
                <strong
                  style={{
                    display: "block",
                    fontSize: "0.92rem",
                    color: "#1b3a26",
                  }}
                >
                  {t.selectedPin}
                </strong>
                <span className="listing-meta" style={{ fontSize: "0.8rem" }}>
                  {droppedPin.coords.lat.toFixed(5)},{" "}
                  {droppedPin.coords.lng.toFixed(5)}
                </span>
              </div>
              <div className="listing-actions" style={{ margin: 0 }}>
                <a
                  className="button-primary"
                  href={`https://www.google.com/maps/dir/?api=1&destination=${droppedPin.coords.lat.toFixed(6)},${droppedPin.coords.lng.toFixed(6)}`}
                  target="_blank"
                  rel="noreferrer"
                  data-testid="link-map-navigate"
                >
                  <Navigation size={15} /> {t.navigateGoogleMaps}
                </a>
                <button
                  className="button-secondary"
                  type="button"
                  onClick={() => setDroppedPin(null)}
                >
                  {t.clearPin}
                </button>
              </div>
            </div>
          )}

          {selectedPlotBiz && (
            <div
              style={{
                padding: "12px 16px",
                background: "#fffbeb",
                borderBottom: "2px solid #d97706",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "10px",
              }}
              data-testid="card-selected-plot-business"
            >
              <div>
                <strong
                  style={{
                    display: "block",
                    fontSize: "0.95rem",
                    color: "#451a03",
                  }}
                >
                  {pickField(selectedPlotBiz.biz, [
                    "Besigheidsnaam / Business Name",
                    "Business Name",
                  ])}
                  {pickField(selectedPlotBiz.biz, [
                    "Plotnommer / Plot Number",
                    "Plot Number",
                  ])
                    ? ` — ${t.plot} ${pickField(selectedPlotBiz.biz, ["Plotnommer / Plot Number", "Plot Number"]).replace(/^plot\s*/i, "")}`
                    : ""}
                </strong>
                <span className="listing-meta">
                  {formatBusinessCategoryLabel(
                    pickField(selectedPlotBiz.biz, [
                      "Kategorie / Category",
                      "Category",
                    ]),
                    lang,
                  )}
                </span>
              </div>
              <div className="listing-actions" style={{ margin: 0 }}>
                <button
                  className="button-primary"
                  type="button"
                  onClick={() => setSelectedBusiness(selectedPlotBiz.biz)}
                >
                  {lang === "af" ? "Sien profiel" : "View profile"}
                </button>
                <button
                  className="button-secondary"
                  type="button"
                  onClick={() => setSelectedPlotBiz(null)}
                >
                  <X size={15} />
                </button>
              </div>
            </div>
          )}

          <div
            className="map-viewport"
            onPointerDown={pointerDown}
            onPointerMove={pointerMove}
            onPointerUp={pointerUp}
            onPointerCancel={pointerUp}
            onWheel={(event) => {
              event.preventDefault();
              zoomMap(event.deltaY < 0 ? 1.12 : 0.9);
            }}
            role="img"
            aria-label={t.agriculturalArea}
            tabIndex={0}
            data-testid="map-interactive-viewer"
          >
            <div
              ref={mapLayerRef}
              style={{
                position: "relative",
                width: "100%",
                aspectRatio: `${MAP_SVG_WIDTH} / ${MAP_SVG_HEIGHT}`,
                transform: `translate(${mapView.x}px, ${mapView.y}px) scale(${mapView.scale})`,
                transformOrigin: "center center",
                userSelect: "none",
              }}
            >
              <img
                src={plotMapPath || "/kromdraai-plot-map.svg"}
                alt={t.agriculturalArea}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                draggable={false}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "fill",
                  display: "block",
                  borderRadius: "10px",
                }}
                data-testid="kromdraai-real-map-image"
              />

              <svg
                viewBox={MAP_VIEWBOX}
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  pointerEvents: pickMode ? "none" : "auto",
                  zIndex: 4,
                }}
                aria-label="Color-coded business plots"
              >
                {plottedBusinesses.map(
                  ({ biz, idx, plotNum, polyMatch, sheetPlot, palette }) => {
                    const bounds = KROMDRAAI_MAP_BOUNDS || plotMapBounds;
                    const sheetPoints =
                      !polyMatch && sheetPlot && sheetPlot.corners.length >= 3
                        ? sheetPlot.corners
                            .map((c) => {
                              const f = gpsToMapFraction(c, bounds);
                              return `${((f.xPct / 100) * MAP_SVG_WIDTH).toFixed(1)},${((f.yPct / 100) * MAP_SVG_HEIGHT).toFixed(1)}`;
                            })
                            .join(" ")
                        : null;
                    const points = polyMatch?.entry.points || sheetPoints;
                    if (!points) return null;

                    const labelPos = polyMatch?.entry.label;
                    const displayPlotLabel =
                      polyMatch?.key || (plotNum ? String(plotNum) : "");
                    const bizTitle = pickField(biz, [
                      "Besigheidsnaam / Business Name",
                      "Business Name",
                    ]);
                    const isSelected =
                      selectedPlotBiz?.biz === biz ||
                      (searchedPlot?.plotNumber !== undefined &&
                        (String(plotNum) === searchedPlot.plotNumber ||
                          polyMatch?.key === searchedPlot.plotNumber));

                    return (
                      <g
                        key={String(biz._id || idx)}
                        data-plot-marker="true"
                        style={{ cursor: "pointer" }}
                        onClick={(e) => {
                          e.stopPropagation();
                          const center = getPolygonCenter(points, labelPos);
                          if (center) {
                            setSearchedPlot(null);
                            setSelectedPlotBiz({
                              biz,
                              x: center.xPct,
                              y: center.yPct,
                            });
                          }
                        }}
                      >
                        <title>
                          {bizTitle}
                          {displayPlotLabel
                            ? ` (${t.plot} ${displayPlotLabel})`
                            : ""}
                        </title>
                        <polygon
                          points={points}
                          fill={palette.fill}
                          fillOpacity={isSelected ? 0.62 : 0.38}
                          stroke={isSelected ? "#111827" : palette.stroke}
                          strokeWidth={isSelected ? 2.4 : 1.3}
                        />
                      </g>
                    );
                  },
                )}
                {searchedPlot &&
                  mapCoords[searchedPlot.plotNumber]?.gate &&
                  (() => {
                    const bounds = KROMDRAAI_MAP_BOUNDS || plotMapBounds;
                    const gf = gpsToMapFraction(
                      mapCoords[searchedPlot.plotNumber].gate!,
                      bounds,
                    );
                    return (
                      <circle
                        cx={(gf.xPct / 100) * MAP_SVG_WIDTH}
                        cy={(gf.yPct / 100) * MAP_SVG_HEIGHT}
                        r={6}
                        fill="#2563eb"
                        stroke="#ffffff"
                        strokeWidth={2}
                      >
                        <title>Gate</title>
                      </circle>
                    );
                  })()}
                {showEditMap && pickedCorners.length > 0 && (
                  <polygon
                    points={pickedCorners.map((c) => `${c.x},${c.y}`).join(" ")}
                    fill="#2563eb"
                    fillOpacity={0.35}
                    stroke="#1e40af"
                    strokeWidth={2.5}
                  />
                )}
              </svg>

              {droppedPin && (
                <div
                  style={{
                    position: "absolute",
                    left: `${droppedPin.xPct}%`,
                    top: `${droppedPin.yPct}%`,
                    transform: "translate(-50%, -100%)",
                    pointerEvents: "none",
                    zIndex: 6,
                    filter: "drop-shadow(0 2px 3px rgba(0, 0, 0, 0.45))",
                  }}
                >
                  <MapPin
                    size={22}
                    fill="#dc2626"
                    color="#ffffff"
                    strokeWidth={2}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {bizList.length > 0 && (
          <div style={{ marginTop: "14px" }}>
            <div className="section-head">
              <div>
                <span className="eyebrow">{t.businesses}</span>
                <h3>
                  {lang === "en"
                    ? "Businesses on the Map"
                    : "Besighede op die Kaart"}
                </h3>
              </div>
            </div>
            <div className="shortcut-grid">
              {plottedBusinesses.map(
                ({ biz, idx, plotNum, polyMatch, palette }) => {
                  const bizTitle = pickField(biz, [
                    "Besigheidsnaam / Business Name",
                    "Business Name",
                  ]);
                  const plotClean =
                    polyMatch?.key ||
                    (plotNum
                      ? String(plotNum)
                      : pickField(biz, [
                          "Plotnommer / Plot Number",
                          "Plot Number",
                        ]).replace(/^plot\s*/i, ""));
                  return (
                    <button
                      key={String(biz._id || idx)}
                      type="button"
                      className="shortcut"
                      onClick={() => setSelectedBusiness(biz)}
                      data-testid={`map-biz-button-${idx}`}
                    >
                      <span
                        style={{
                          width: "11px",
                          height: "11px",
                          borderRadius: "50%",
                          backgroundColor: palette.fill,
                          border: `1.5px solid ${palette.stroke}`,
                          flexShrink: 0,
                        }}
                      />
                      <span>
                        {bizTitle}
                        {plotClean ? ` (${t.plot} ${plotClean})` : ""}
                      </span>
                      <ChevronRight size={15} />
                    </button>
                  );
                },
              )}
            </div>
          </div>
        )}

        {pinnedBusinesses.length > 0 && (
          <div style={{ marginTop: "18px" }}>
            <div className="section-head">
              <div>
                <span className="eyebrow">{t.businesses}</span>
                <h3>
                  {lang === "en"
                    ? "Verified Business Locations"
                    : "Geverifieerde Besigheidsliggings"}
                </h3>
              </div>
            </div>
            <div className="shortcut-grid">
              {pinnedBusinesses.map((biz) => {
                const plotClean = pickField(biz, [
                  "Plotnommer / Plot Number",
                  "Plot Number",
                ]).replace(/^plot\s*/i, "");
                const pinUrl = pickField(biz, [
                  "Google Maps Ligging Skakel / Google Maps Pin Link",
                  "Google Maps Pin Link",
                ]);
                return (
                  <a
                    key={String(biz._id)}
                    className="shortcut"
                    href={pinUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MapPin className="shortcut-icon" size={20} />
                    <span>
                      {pickField(biz, [
                        "Besigheidsnaam / Business Name",
                        "Business Name",
                      ])}
                      {plotClean ? ` (${t.plot} ${plotClean})` : ""}
                    </span>
                    <ArrowUpRight size={15} />
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </section>
    );
  };

  const activeSection =
    section === "home"
      ? renderHome()
      : section === "businesses"
        ? sectionContent(
            "businesses",
            t.businessIntro,
            t.addBusiness,
            forms.business,
            renderBusinessCard,
          )
        : section === "marketplace"
          ? sectionContent(
              "marketplace",
              t.marketIntro,
              t.postItem,
              forms.marketplace,
              renderMarketCard,
            )
          : section === "events"
            ? sectionContent(
                "events",
                t.eventIntro,
                t.postEvent,
                forms.event,
                (row) => renderEventOrNoticeCard(row, "events"),
              )
            : section === "notices"
              ? renderNoticesSection()
              : renderMap();

  return (
    <div className="app-shell">
      {renderHeader()}
      <main className="main-wrap">{activeSection}</main>
      <nav
        className="mobile-nav"
        aria-label={lang === "en" ? "Main navigation" : "Hoofnavigasie"}
        style={{
          gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
        }}
      >
        {navItems.map(({ key, icon: Icon }) => (
          <button
            type="button"
            key={key}
            onClick={() => visit(key)}
            className={section === key ? "active" : ""}
            data-testid={`mobile-nav-${key}`}
            style={{ minWidth: 0, paddingLeft: "2px", paddingRight: "2px" }}
          >
            <Icon size={17} />
            <span
              style={{
                fontSize: "0.6rem",
                lineHeight: 1.15,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth: "100%",
              }}
            >
              {t[key]}
            </span>
          </button>
        ))}
      </nav>
      {selectedBusiness && (
        <BusinessProfile
          row={selectedBusiness}
          lang={lang}
          onClose={() => setSelectedBusiness(null)}
          onOpenImage={openImage}
        />
      )}
      {lightbox && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={t.fullImage}
          onClick={() => setLightbox(null)}
          onWheel={(event) => {
            event.preventDefault();
            zoomLightbox(event.deltaY < 0 ? 1.15 : 0.87);
          }}
          data-testid="lightbox-image"
        >
          <button
            className="lightbox-close"
            type="button"
            onClick={() => setLightbox(null)}
            aria-label={t.close}
            data-testid="button-close-lightbox"
          >
            <X size={22} />
          </button>
          <div
            className="lightbox-zoom-tools"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="icon-button"
              type="button"
              onClick={() => zoomLightbox(1.25)}
              aria-label={t.zoomIn}
              data-testid="button-lightbox-zoom-in"
            >
              <Plus size={17} />
            </button>
            <button
              className="icon-button"
              type="button"
              onClick={() => zoomLightbox(0.8)}
              aria-label={t.zoomOut}
              data-testid="button-lightbox-zoom-out"
            >
              <Minus size={17} />
            </button>
            <button
              className="icon-button"
              type="button"
              onClick={() => setLightboxZoom(1)}
              aria-label={t.resetMap}
              data-testid="button-lightbox-reset"
            >
              <Compass size={16} />
            </button>
          </div>
          <img
            src={lightbox.src}
            alt={lightbox.title}
            style={{ transform: `scale(${lightboxZoom})` }}
            onClick={(event) => event.stopPropagation()}
          />
          <span className="lightbox-caption">{lightbox.title}</span>
        </div>
      )}
    </div>
  );
}

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={AppContent} />
      <Route component={NotFound} />
    </Switch>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <RoutedErrorBoundary>
            <Router />
          </RoutedErrorBoundary>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;