import { useCallback, useEffect, useState } from "react";
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Flame,
  LoaderCircle,
  RefreshCw,
  Sun,
  Thermometer,
  Wind,
} from "lucide-react";
import type { Lang } from "@/lib/community-data";

const WEATHER_URL =
  "https://api.open-meteo.com/v1/forecast?latitude=-24.83613&longitude=27.44052&current=temperature_2m,relative_humidity_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,relative_humidity_2m_min,wind_speed_10m_max,precipitation_sum,weather_code&timezone=Africa%2FJohannesburg&forecast_days=3&past_days=21&wind_speed_unit=kmh";

type DailyWeather = {
  time: string[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  relative_humidity_2m_min: number[];
  wind_speed_10m_max: number[];
  precipitation_sum: number[];
  weather_code: number[];
};

type WeatherData = {
  current: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
  };
  daily: DailyWeather;
};

type DangerLevel = "blue" | "green" | "yellow" | "orange" | "red";
type DangerRating = { level: DangerLevel; score: number };

const rainCorrectionTable = [
  [0.7, 0.9, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [0.6, 0.8, 0.9, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [0.5, 0.7, 0.9, 0.9, 1, 1, 1, 1, 1, 1, 1, 1],
  [0.4, 0.6, 0.8, 0.9, 0.9, 1, 1, 1, 1, 1, 1, 1],
  [0.4, 0.6, 0.7, 0.8, 0.9, 0.9, 1, 1, 1, 1, 1, 1],
  [0.3, 0.5, 0.7, 0.8, 0.8, 0.9, 1, 1, 1, 1, 1, 1],
  [0.2, 0.5, 0.6, 0.7, 0.8, 0.8, 0.9, 1, 1, 1, 1, 1],
  [0.2, 0.4, 0.5, 0.7, 0.7, 0.8, 0.9, 1, 1, 1, 1, 1],
  [0.1, 0.3, 0.4, 0.6, 0.6, 0.7, 0.8, 0.9, 1, 1, 1, 1],
  [0.1, 0.2, 0.4, 0.5, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1, 1],
  [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.7, 0.8, 0.9, 1, 1],
  [0.1, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.8, 0.9, 1],
  [0.1, 0.1, 0.1, 0.2, 0.4, 0.5, 0.6, 0.6, 0.7, 0.8, 0.9, 1],
];

const rainBands = [
  2.6, 5.2, 7.6, 10.2, 12.8, 15.3, 20.5, 25.5, 38.4, 51.1, 63.8, 76.5,
];

function windAdjustment(speed: number): number {
  if (speed <= 2) return 0;
  if (speed <= 8) return 5;
  if (speed <= 16) return 10;
  if (speed <= 25) return 15;
  if (speed <= 32) return 20;
  if (speed <= 36) return 25;
  if (speed <= 41) return 30;
  if (speed <= 45) return 35;
  return 40;
}

function rainColumn(daysSince: number): number {
  if (daysSince <= 5) return daysSince;
  if (daysSince <= 7) return 6;
  if (daysSince <= 9) return 7;
  if (daysSince <= 11) return 8;
  if (daysSince <= 14) return 9;
  if (daysSince <= 19) return 10;
  return 11;
}

function rainFactor(daily: DailyWeather, todayIndex: number): number {
  for (let index = todayIndex; index >= 0; index -= 1) {
    const rainfall = daily.precipitation_sum[index] ?? 0;
    if (rainfall < 0.1) continue;
    const rainDate = Date.parse(`${daily.time[index]}T00:00:00Z`);
    const todayDate = Date.parse(`${daily.time[todayIndex]}T00:00:00Z`);
    const daysSince = Math.max(
      0,
      Math.floor((todayDate - rainDate) / 86_400_000),
    );
    const band = rainBands.findIndex((maximum) => rainfall <= maximum);
    return rainCorrectionTable[
      band < 0 ? rainCorrectionTable.length - 1 : band
    ][rainColumn(daysSince)];
  }
  return 1;
}

export function calculateSouthAfricanFdi(
  temperature: number,
  humidity: number,
  wind: number,
  daily: DailyWeather,
  todayIndex: number,
): DangerRating | null {
  if (![temperature, humidity, wind].every(Number.isFinite)) return null;
  const initial =
    temperature - 35 - (35 - temperature) / 30 + (100 - humidity) * 0.37 + 30;
  const score = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        (initial + windAdjustment(wind)) * rainFactor(daily, todayIndex),
      ),
    ),
  );
  const level: DangerLevel =
    score <= 20
      ? "blue"
      : score <= 45
        ? "green"
        : score <= 60
          ? "yellow"
          : score <= 75
            ? "orange"
            : "red";
  return { level, score };
}

function weatherDescription(
  code: number,
  lang: Lang,
): { label: string; icon: typeof Sun } {
  const af = lang === "af";
  if (code === 0) return { label: af ? "Sonnig" : "Clear", icon: Sun };
  if (code === 1)
    return { label: af ? "Meestal sonnig" : "Mostly clear", icon: Sun };
  if (code === 2)
    return {
      label: af ? "Gedeeltelik bewolk" : "Partly cloudy",
      icon: CloudSun,
    };
  if (code === 3) return { label: af ? "Bewolk" : "Overcast", icon: Cloud };
  if (code === 45 || code === 48)
    return { label: af ? "Mis" : "Fog", icon: CloudFog };
  if (code >= 51 && code <= 57)
    return { label: af ? "Motreën" : "Drizzle", icon: CloudDrizzle };
  if (code >= 61 && code <= 67)
    return { label: af ? "Reën" : "Rain", icon: CloudRain };
  if (code >= 71 && code <= 77)
    return { label: af ? "Sneeu" : "Snow", icon: CloudSnow };
  if (code >= 80 && code <= 82)
    return { label: af ? "Reënbuie" : "Rain showers", icon: CloudRain };
  if (code >= 85 && code <= 86)
    return { label: af ? "Sneeubuie" : "Snow showers", icon: CloudSnow };
  if (code >= 95)
    return {
      label: af ? "Donderstorms" : "Thunderstorms",
      icon: CloudLightning,
    };
  return { label: af ? "Gedeeltelik bewolk" : "Partly cloudy", icon: CloudSun };
}

const text = {
  en: {
    title: "Kromdraai Weather & Fire Risk",
    place: "Kromdraai, Limpopo",
    temperature: "Temperature",
    humidity: "Humidity",
    wind: "Wind",
    threeDay: "3-day outlook",
    today: "Today",
    tomorrow: "Tomorrow",
    loading: "Loading local weather…",
    error: "Weather is unavailable right now.",
    retry: "Retry",
    fireRisk: "Fire danger",
    openFire: "View fire updates",
    estimate: "Estimated SA Fire Danger Index · not an official warning",
    blue: "Blue · Low",
    green: "Green · Moderate",
    yellow: "Yellow · High",
    orange: "Orange · Very High",
    red: "Red · Extremely High",
    weatherSource: "Weather data: ",
    fireMethod: "SA National Fire Danger Rating System",
  },
  af: {
    title: "Kromdraai-weer en brandgevaar",
    place: "Kromdraai, Limpopo",
    temperature: "Temperatuur",
    humidity: "Humiditeit",
    wind: "Wind",
    threeDay: "3-dae-voorspelling",
    today: "Vandag",
    tomorrow: "Môre",
    loading: "Plaaslike weer laai…",
    error: "Weer is tans nie beskikbaar nie.",
    retry: "Probeer weer",
    fireRisk: "Brandgevaar",
    openFire: "Sien brandinligting",
    estimate:
      "Geskatte SA-brandgevaarindeks · nie ’n amptelike waarskuwing nie",
    blue: "Blou · Laag",
    green: "Groen · Matig",
    yellow: "Geel · Hoog",
    orange: "Oranje · Baie hoog",
    red: "Rooi · Uiters hoog",
    weatherSource: "Weerdata: ",
    fireMethod: "Suid-Afrikaanse Nasionale Brandgevaargraderingstelsel",
  },
};

function dayLabel(
  date: string,
  index: number,
  lang: Lang,
  t: typeof text.en,
): string {
  if (index === 0) return t.today;
  if (index === 1) return t.tomorrow;
  return new Intl.DateTimeFormat(lang === "af" ? "af-ZA" : "en-ZA", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(`${date}T12:00:00`));
}

export function WeatherCard({
  lang,
  onFireClick,
}: {
  lang: Lang;
  onFireClick: () => void;
}) {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const t = text[lang];

  const loadWeather = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(false);
    try {
      const response = await fetch(WEATHER_URL, { signal, cache: "no-store" });
      if (!response.ok)
        throw new Error(`Weather service returned ${response.status}`);
      const data = (await response.json()) as WeatherData;
      if (!data.current || !data.daily?.time?.length)
        throw new Error("Weather data is incomplete");
      setWeather(data);
    } catch (cause) {
      if (cause instanceof Error && cause.name === "AbortError") return;
      setError(true);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadWeather(controller.signal);
    const refresh = window.setInterval(
      () => void loadWeather(),
      30 * 60 * 1000,
    );
    return () => {
      controller.abort();
      window.clearInterval(refresh);
    };
  }, [loadWeather]);

  const dateKey = weather?.current.time.slice(0, 10);
  const todayIndex =
    weather?.daily.time.findIndex((date) => date === dateKey) ?? -1;
  const safeTodayIndex =
    todayIndex >= 0
      ? todayIndex
      : Math.max(0, (weather?.daily.time.length ?? 1) - 3);
  const danger =
    weather && todayIndex >= 0
      ? calculateSouthAfricanFdi(
          weather.daily.temperature_2m_max[todayIndex] ??
            weather.current.temperature_2m,
          weather.daily.relative_humidity_2m_min[todayIndex] ??
            weather.current.relative_humidity_2m,
          weather.daily.wind_speed_10m_max[todayIndex] ??
            weather.current.wind_speed_10m,
          weather.daily,
          todayIndex,
        )
      : null;

  return (
    <section
      className="weather-card"
      aria-labelledby="weather-title"
      data-testid="card-local-weather"
    >
      <div className="weather-heading">
        <div>
          <span className="eyebrow">{t.place}</span>
          <h2 id="weather-title">{t.title}</h2>
        </div>
        {loading && !weather ? (
          <LoaderCircle
            className="weather-spinner"
            size={19}
            aria-label={t.loading}
          />
        ) : (
          <button
            className="weather-refresh"
            type="button"
            onClick={() => void loadWeather()}
            aria-label={t.retry}
            data-testid="button-weather-refresh"
          >
            <RefreshCw size={16} />
          </button>
        )}
      </div>
      {weather && (
        <div className="weather-content">
          <div className="weather-current">
            <div className="weather-temperature">
              <Thermometer size={20} />
              <strong>{Math.round(weather.current.temperature_2m)}°</strong>
              <span>C</span>
            </div>
            <div className="weather-measure">
              <Droplets size={16} />
              <span>{t.humidity}</span>
              <strong>
                {Math.round(weather.current.relative_humidity_2m)}%
              </strong>
            </div>
            <div className="weather-measure">
              <Wind size={16} />
              <span>{t.wind}</span>
              <strong>{Math.round(weather.current.wind_speed_10m)} km/h</strong>
            </div>
          </div>
          <div className="weather-risk-row">
            <span className="weather-risk-label">
              <Flame size={16} />
              {t.fireRisk}
            </span>
            {danger ? (
              <button
                type="button"
                className={`fdi-badge ${danger.level}`}
                onClick={onFireClick}
                data-testid="button-weather-fire-risk"
              >
                {t[danger.level]} <span>{danger.score}</span>
              </button>
            ) : (
              <span className="fdi-badge unavailable">{t.error}</span>
            )}
          </div>
          <p className="weather-estimate">{t.estimate}</p>
          <div className="weather-outlook">
            <h3>{t.threeDay}</h3>
            <div className="weather-days">
              {weather.daily.time
                .slice(safeTodayIndex, safeTodayIndex + 3)
                .map((date, offset) => {
                  const index = safeTodayIndex + offset;
                  const { label: condition, icon: Icon } = weatherDescription(
                    weather.daily.weather_code[index],
                    lang,
                  );
                  return (
                    <div
                      className="weather-day"
                      key={date}
                      data-testid={`weather-day-${offset}`}
                    >
                      <span>{dayLabel(date, offset, lang, t)}</span>
                      <Icon size={19} aria-hidden="true" />
                      <strong>
                        {Math.round(weather.daily.temperature_2m_max[index])}°{" "}
                        <small>
                          /{" "}
                          {Math.round(weather.daily.temperature_2m_min[index])}°
                        </small>
                      </strong>
                      <small>{condition}</small>
                    </div>
                  );
                })}
            </div>
          </div>
          <button
            className="weather-fire-link"
            type="button"
            onClick={onFireClick}
            data-testid="link-weather-fire-updates"
          >
            <Flame size={15} />
            {t.openFire}
          </button>
          <p className="weather-attribution">
            {t.weatherSource}
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
              Open-Meteo
            </a>
            {" · "}
            <a
              href="https://www.nda.gov.za/phocadownloadpap/Acts/National%20Fire%20Danger%20Rating%20system.pdf"
              target="_blank"
              rel="noreferrer"
            >
              {t.fireMethod}
            </a>
          </p>
        </div>
      )}
      {error && !weather && (
        <div className="weather-error" role="status">
          <p>{t.error}</p>
          <button
            type="button"
            className="text-link"
            onClick={() => void loadWeather()}
          >
            {t.retry}
          </button>
        </div>
      )}
    </section>
  );
}
