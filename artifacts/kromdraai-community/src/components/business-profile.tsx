import { useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BadgePercent,
  CalendarDays,
  Clock3,
  MapPin,
  MapPinned,
  MessageCircle,
  Phone,
  Store,
  Utensils,
  X,
} from "lucide-react";
import {
  type CommunityRow,
  type Lang,
  localizeCategory,
  localizedBusinessText,
} from "@/lib/community-data";
import { PhotoGallery, splitImageUrls } from "@/components/photo-gallery";

type ProfileTab = "menu" | "specials" | "events";

interface BusinessProfileProps {
  row: CommunityRow;
  lang: Lang;
  onClose: () => void;
  onOpenImage: (src: string, title: string) => void;
}

function field(row: CommunityRow, keys: string[]): string {
  for (const key of keys) {
    const val = row[key];
    if (typeof val === "string") {
      const clean = val.trim();
      if (clean && !/^loading\.{0,3}$/i.test(clean)) return clean;
    } else if (val !== undefined && val !== null && typeof val !== "boolean") {
      const str = String(val).trim();
      if (str && !/^loading\.{0,3}$/i.test(str)) return str;
    }
  }
  return "";
}

function cleanLocalized(
  row: CommunityRow,
  lang: Lang,
  enKeys: string[],
  afKeys: string[],
): string {
  const val = localizedBusinessText(row, lang, enKeys, afKeys, "");
  return val && !/^loading\.{0,3}$/i.test(val.trim()) ? val.trim() : "";
}

function whatsappHref(number: string, text?: string): string {
  const digits = String(number || "").replace(/\D/g, "");
  if (!digits) return "";
  const normalized = digits.startsWith("27")
    ? digits
    : digits.startsWith("0")
      ? `27${digits.slice(1)}`
      : digits;
  return `https://wa.me/${normalized}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function BusinessProfile({
  row,
  lang,
  onClose,
  onOpenImage,
}: BusinessProfileProps) {
  const [tab, setTab] = useState<ProfileTab>("menu");

  const name =
    field(row, [
      "Besigheidsnaam / Business Name",
      "Business Name",
      "Business_Name",
      "Business_Name_AF",
    ]) || (lang === "af" ? "Plaaslike Besigheid" : "Local Business");

  const categoryRaw = field(row, ["Kategorie / Category", "Category"]);
  const category = localizeCategory(categoryRaw, lang);

  const plotRaw = field(row, ["Plotnommer / Plot Number", "Plot Number"]);
  const plotClean = plotRaw.replace(/^plot\s*/i, "");

  const shortDesc = cleanLocalized(
    row,
    lang,
    [
      "Details_EN",
      "Kort Beskrywing /  Short Description",
      "Kort Beskrywing / Short Description",
      "Short Description",
      "Kort Beskrywing",
    ],
    ["Details_AF", "Desc_AF", "Short_Description_AF", "Kort_Beskrywing_AF"],
  );

  const hours = field(row, ["Oopmaakure / Opening Hours", "Opening Hours"]);
  const primaryPhone = field(row, [
    "Primêre Kontaknommer / Primary Contact Number",
    "Primary Contact Number",
    "WhatsApp Number",
  ]);
  const secondaryPhone = field(row, [
    "Sekondêre Kontaknommer / Secondary Contact Number",
    "Secondary Contact Number",
  ]);
  const mapsLink = field(row, [
    "Google Maps Ligging Skakel / Google Maps Pin Link",
    "Google Maps Pin Link",
  ]);

  // Logo is strictly 1 image
  const rawLogo = field(row, [
    "Logo_URL",
    "Direct_Image_URL",
    "Logo / Besigheidsfoto / Logo / Main Business Profile",
  ]);
  const logoUrl = splitImageUrls(rawLogo)[0] || "";

  const menuText = cleanLocalized(
    row,
    lang,
    [
      "Menu_EN",
      "Spyskaart en/of Dienste (Teks) / Menu and/or Services (Text)",
      "Menu and/or Services (Text)",
    ],
    ["Menu_AF"],
  );
  const menuImage = field(row, [
    "Menu_Image_URL",
    "Spyskaart of Dienste (Foto) / Menu and/or Services (Image)",
    "Menu and/or Services (Image)",
  ]);

  const specialsText = cleanLocalized(
    row,
    lang,
    [
      "Specials_EN",
      "Huidige Spesiale Aanbiedinge (Teks) / Current Specials (Text)",
      "Current Specials (Text)",
    ],
    ["Specials_AF"],
  );
  const specialsImage = field(row, [
    "Specials_Image_URL",
    "Huidige Spesiale Aanbiedinge (Foto) / Current Specials (Image)",
    "Current Specials (Image)",
  ]);

  const eventsText = cleanLocalized(
    row,
    lang,
    [
      "Events_EN",
      "Komende Besigheidsgeleenthede (Teks) / Upcoming Business Events (Text)",
      "Upcoming Business Events (Text)",
    ],
    ["Events_AF"],
  );
  const eventPoster = field(row, [
    "Events_Image_URL",
    "Event_Poster_URL",
    "Komende Geleentheid Plakkaat (Foto) / Upcoming Business Events Poster (Image)",
    "Upcoming Business Events Poster (Image)",
  ]);

  const t = {
    back: lang === "af" ? "Terug" : "Back",
    close: lang === "af" ? "Maak toe" : "Close",
    plot: lang === "af" ? "Erf" : "Plot",
    menuTab: lang === "af" ? "Spyskaart & Dienste" : "Menu & Services",
    specialsTab: lang === "af" ? "Spesiale Aanbiedinge" : "Specials",
    eventsTab: lang === "af" ? "Gebeure" : "Events",
    whatsapp: lang === "af" ? "WhatsApp Besigheid" : "WhatsApp Business",
    call: lang === "af" ? "Skakel" : "Call",
    altCall: lang === "af" ? "Alternatiewe nommer" : "Secondary number",
    directions: lang === "af" ? "Google Maps Aanwysings" : "Google Maps Directions",
    hoursLabel: lang === "af" ? "Oopmaakure" : "Opening hours",
    emptyMenu:
      lang === "af"
        ? "Geen spyskaart of dienste is nog gelaai nie."
        : "No menu or services have been added yet.",
    emptySpecials:
      lang === "af"
        ? "Geen huidige spesiale aanbiedinge nie."
        : "No current specials listed.",
    emptyEvents:
      lang === "af"
        ? "Geen komende besigheidsgeleenthede nie."
        : "No upcoming business events listed.",
    tapZoom: lang === "af" ? "Tik op beeld om te vergroot" : "Tap image to zoom",
  };

  const tabConfig: Record<
    ProfileTab,
    { text: string; image: string; empty: string }
  > = {
    menu: { text: menuText, image: menuImage, empty: t.emptyMenu },
    specials: {
      text: specialsText,
      image: specialsImage,
      empty: t.emptySpecials,
    },
    events: { text: eventsText, image: eventPoster, empty: t.emptyEvents },
  };

  const { text: activeText, image: activeImage, empty: emptyCopy } =
    tabConfig[tab];
  const hasGalleryImages = splitImageUrls(activeImage).length > 0;

  const waLink = whatsappHref(
    primaryPhone,
    lang === "af"
      ? `Hallo ${name}, ek het julle op die Kromdraai Gemeenskap App gesien.`
      : `Hi ${name}, I found you on the Kromdraai Community App.`,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="business-profile-title"
      onClick={onClose}
      data-testid="modal-business-profile"
    >
      <div
        className="relative w-full max-w-2xl rounded-2xl bg-[#fbfcf8] text-[#18261c] shadow-2xl border border-[#d7e2d8] overflow-hidden my-auto max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#e3ece4] bg-white">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2d5a3c] hover:underline"
            data-testid="button-profile-back"
          >
            <ArrowLeft size={16} />
            {t.back}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-1.5 rounded-full text-[#4a5d4f] hover:bg-[#eef4ef]"
            data-testid="button-profile-close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* Header info */}
          <div className="flex items-start gap-4">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={name}
                referrerPolicy="no-referrer"
                onClick={() => onOpenImage(logoUrl, name)}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover border border-[#d7e2d8] shrink-0 cursor-pointer bg-white"
              />
            ) : (
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-[#eef4ef] border border-[#d7e2d8] flex items-center justify-center text-[#2d5a3c] shrink-0">
                <Store size={30} />
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-1.5">
              <h2
                id="business-profile-title"
                className="text-xl sm:text-2xl font-bold text-[#18261c] leading-tight"
              >
                {name}
              </h2>

              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                {category && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-medium bg-[#e7f1ea] text-[#234930]">
                    {category}
                  </span>
                )}
                {plotClean && (
                  <span className="inline-flex items-center gap-1 text-[#4a5d4f] font-medium">
                    <MapPin size={14} className="text-[#2d5a3c]" />
                    {t.plot} {plotClean}
                  </span>
                )}
              </div>

              {shortDesc && (
                <p className="text-sm text-[#3c4f41] leading-snug pt-0.5">
                  {shortDesc}
                </p>
              )}

              {hours && (
                <p className="flex items-center gap-1.5 text-xs sm:text-sm text-[#4a5d4f]">
                  <Clock3 size={14} className="text-[#2d5a3c] shrink-0" />
                  <span>
                    <strong>{t.hoursLabel}:</strong> {hours}
                  </span>
                </p>
              )}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2.5">
            {waLink && (
              <a
                href={waLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2d5a3c] text-white text-sm font-semibold hover:bg-[#23472f] transition"
              >
                <MessageCircle size={16} />
                {t.whatsapp}
              </a>
            )}
            {primaryPhone && (
              <a
                href={`tel:${primaryPhone.replace(/\s+/g, "")}`}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-[#cddbcf] text-[#18261c] text-sm font-medium hover:bg-[#f2f7f3] transition"
              >
                <Phone size={15} className="text-[#2d5a3c]" />
                {t.call}: {primaryPhone}
              </a>
            )}
            {secondaryPhone && (
              <a
                href={`tel:${secondaryPhone.replace(/\s+/g, "")}`}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-[#cddbcf] text-[#18261c] text-sm font-medium hover:bg-[#f2f7f3] transition"
              >
                <Phone size={15} className="text-[#2d5a3c]" />
                {t.altCall}: {secondaryPhone}
              </a>
            )}
            {mapsLink && (
              <a
                href={mapsLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-[#cddbcf] text-[#18261c] text-sm font-medium hover:bg-[#f2f7f3] transition"
              >
                <MapPinned size={15} className="text-[#2d5a3c]" />
                {t.directions}
                <ArrowUpRight size={14} />
              </a>
            )}
          </div>

          {/* Section Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-[#e3ece4] pb-3">
            <button
              type="button"
              onClick={() => setTab("menu")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold transition ${
                tab === "menu"
                  ? "bg-[#2d5a3c] text-white"
                  : "bg-white border border-[#d7e2d8] text-[#2c3e31] hover:bg-[#eef4ef]"
              }`}
            >
              <Utensils size={15} />
              {t.menuTab}
            </button>
            <button
              type="button"
              onClick={() => setTab("specials")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold transition ${
                tab === "specials"
                  ? "bg-[#2d5a3c] text-white"
                  : "bg-white border border-[#d7e2d8] text-[#2c3e31] hover:bg-[#eef4ef]"
              }`}
            >
              <BadgePercent size={15} />
              {t.specialsTab}
            </button>
            <button
              type="button"
              onClick={() => setTab("events")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold transition ${
                tab === "events"
                  ? "bg-[#2d5a3c] text-white"
                  : "bg-white border border-[#d7e2d8] text-[#2c3e31] hover:bg-[#eef4ef]"
              }`}
            >
              <CalendarDays size={15} />
              {t.eventsTab}
            </button>
          </div>

          {/* Tab Content */}
          <div className="rounded-xl bg-white border border-[#e3ece4] p-4 space-y-4">
            {activeText && (
              <p className="text-sm sm:text-base text-[#1f2f24] whitespace-pre-line leading-relaxed">
                {activeText}
              </p>
            )}

            {hasGalleryImages && (
              <div className="space-y-1.5">
                <PhotoGallery
                  rawUrls={activeImage}
                  title={`${name} — ${tab}`}
                  onOpenImage={onOpenImage}
                />
                <p className="text-xs text-[#5d7062] text-center">
                  {t.tapZoom}
                </p>
              </div>
            )}

            {!activeText && !hasGalleryImages && (
              <p className="text-sm text-[#5d7062] italic py-4 text-center">
                {emptyCopy}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}