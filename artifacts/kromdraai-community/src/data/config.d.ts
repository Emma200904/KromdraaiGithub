// src/data/config.d.ts
export const feedUrls: {
  businesses: string;
  marketplace: string;
  events: string;
  notices: string;
};

export const forms: {
  business: string;
  marketplace: string;
  sold: string;
  event: string;
  notice: string;
};

export const emergencyPhone: string;
export const showWhatsAppSections: boolean;

export const whatsappGroups: {
  emergency: string;
  info: string;
  marketplace: string;
  social: string;
};

export const plotMapPath: string;

type PlotMapPoint = { lat: number; lng: number };
export const plotMapBounds: {
  topLeft: PlotMapPoint;
  topRight: PlotMapPoint;
  bottomLeft: PlotMapPoint;
  bottomRight: PlotMapPoint;
};
