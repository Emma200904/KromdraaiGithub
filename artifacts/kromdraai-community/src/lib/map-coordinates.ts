// src/lib/map-coordinates.ts
// Calibrated affine transformation for Kromdraai_Map_Straight.jpg

export interface PlotMapPoint {
  lat: number;
  lng: number;
}

export interface PlotMapBounds {
  topLeft: PlotMapPoint;
  topRight: PlotMapPoint;
  bottomLeft: PlotMapPoint;
  bottomRight: PlotMapPoint;
}

export const CALIBRATED_PLOT_GPS: Record<string, PlotMapPoint> = {
  "28": { lat: -24.97256350824132, lng: 27.83489834276339 },
  "320": { lat: -24.922209812684102, lng: 27.848348686119945 },
  "426": { lat: -24.934833880475704, lng: 27.907575518077117 },
  "468": { lat: -24.9659528149184, lng: 27.92317873868684 },
};

export const CALIBRATED_PLOT_IMAGE_PCT: Record<
  string,
  { x: number; y: number }
> = {
  "28": { x: 11.4, y: 78.8 },
  "320": { x: 13.4, y: 14.2 },
  "426": { x: 67.4, y: 14.2 },
  "468": { x: 90.8, y: 54.0 },
};

// [xPct, yPct, 1] -> [lat, lng]
const IMG_PCT_TO_GPS = [
  [-0.0002339444444444, 0.0010967925925926],
  [-0.0007794690402477, -0.0002082095975232],
  [-24.908005471981424, 27.83660784365325],
];

// [lat, lng, 1] -> [xPct, yPct]
const GPS_TO_IMG_PCT = [
  [-230.34011904761905, -1213.3145634920635],
  [862.2837301587302, -258.7988095238095],
  [-29743.82876984127, -23003.41011904762],
];

export const KROMDRAAI_MAP_BOUNDS: PlotMapBounds = {
  topLeft: {
    lat: IMG_PCT_TO_GPS[2][0],
    lng: IMG_PCT_TO_GPS[2][1],
  },
  topRight: {
    lat: 100 * IMG_PCT_TO_GPS[0][0] + IMG_PCT_TO_GPS[2][0],
    lng: 100 * IMG_PCT_TO_GPS[0][1] + IMG_PCT_TO_GPS[2][1],
  },
  bottomLeft: {
    lat: 100 * IMG_PCT_TO_GPS[1][0] + IMG_PCT_TO_GPS[2][0],
    lng: 100 * IMG_PCT_TO_GPS[1][1] + IMG_PCT_TO_GPS[2][1],
  },
  bottomRight: {
    lat:
      100 * IMG_PCT_TO_GPS[0][0] +
      100 * IMG_PCT_TO_GPS[1][0] +
      IMG_PCT_TO_GPS[2][0],
    lng:
      100 * IMG_PCT_TO_GPS[0][1] +
      100 * IMG_PCT_TO_GPS[1][1] +
      IMG_PCT_TO_GPS[2][1],
  },
};

export function interpolatePlotCoordinates(
  xFraction: number,
  yFraction: number,
  _bounds: PlotMapBounds = KROMDRAAI_MAP_BOUNDS,
): PlotMapPoint {
  const xPct = xFraction * 100;
  const yPct = yFraction * 100;
  const lat =
    xPct * IMG_PCT_TO_GPS[0][0] +
    yPct * IMG_PCT_TO_GPS[1][0] +
    IMG_PCT_TO_GPS[2][0];
  const lng =
    xPct * IMG_PCT_TO_GPS[0][1] +
    yPct * IMG_PCT_TO_GPS[1][1] +
    IMG_PCT_TO_GPS[2][1];
  return { lat, lng };
}

export function gpsToImagePercent(
  lat: number,
  lng: number,
): { x: number; y: number } {
  const x =
    lat * GPS_TO_IMG_PCT[0][0] +
    lng * GPS_TO_IMG_PCT[1][0] +
    GPS_TO_IMG_PCT[2][0];
  const y =
    lat * GPS_TO_IMG_PCT[0][1] +
    lng * GPS_TO_IMG_PCT[1][1] +
    GPS_TO_IMG_PCT[2][1];
  return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) };
}

export function getPlotImagePosition(
  plotNum: number | string | null | undefined,
): { x: number; y: number } | null {
  if (plotNum === null || plotNum === undefined) return null;
  const key = String(plotNum)
    .replace(/^plot\s*/i, "")
    .trim();
  return CALIBRATED_PLOT_IMAGE_PCT[key] ?? null;
}