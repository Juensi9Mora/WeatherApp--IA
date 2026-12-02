import { solicitarJson } from "./httpClient.js";
import { validarBusquedaCiudad } from "../validators/locationValidators.js";

export async function buscarLugarCiudad(
  nombreCiudad,
  codigoPais,
  paises,
  signal,
) {
  const { ciudad, pais } = validarBusquedaCiudad(
    nombreCiudad,
    codigoPais,
    paises,
  );
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  const params = new URLSearchParams({
    name: ciudad,
    count: "10",
    language: "es",
    format: "json",
  });
  if (pais) {
    params.set("countryCode", pais);
  }
  url.search = params.toString();

  const data = await solicitarJson(url, signal);
  const lugar = (data.results || []).find(
    (resultado) =>
      !pais || resultado.country_code?.toUpperCase() === pais,
  );
  if (!lugar) {
    const countryName =
      paises.find((option) => option.codigo === pais)?.nombre || "";
    throw new Error(
      `No encontramos «${ciudad}»${countryName ? ` en ${countryName}` : ""}. Revisa la búsqueda.`,
    );
  }
  return lugar;
}

function crearUrlPronostico(lugar) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(lugar.latitude),
    longitude: String(lugar.longitude),
    current:
      "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,is_day",
    hourly:
      "soil_moisture_0_to_1cm,soil_moisture_3_to_9cm,soil_temperature_6cm,precipitation",
    temperature_unit: "celsius",
    wind_speed_unit: "kmh",
    timezone: "auto",
    past_days: "1",
    forecast_days: "1",
  }).toString();
  return url;
}

function leerDatosSuelo(forecast) {
  const hourly = forecast.hourly;
  const current = forecast.current;
  if (!hourly?.time?.length || !current?.time) {
    throw new Error("La respuesta no incluye series horarias de suelo.");
  }

  let currentIndex = hourly.time.indexOf(current.time);
  if (currentIndex < 0) {
    const currentHour = current.time.slice(0, 13);
    currentIndex = hourly.time.findIndex((time) => time.startsWith(currentHour));
  }
  if (currentIndex < 0) {
    throw new Error("No se pudieron asociar los datos horarios del suelo.");
  }

  const hourlyValue = (variable) => {
    const value = hourly[variable]?.[currentIndex];
    return Number.isFinite(value) ? value : null;
  };
  const rainfallReadings = hourly.precipitation?.slice(
    Math.max(0, currentIndex - 23),
    currentIndex + 1,
  );
  const rainfall24h =
    rainfallReadings?.length &&
    rainfallReadings.every((value) => Number.isFinite(value))
      ? rainfallReadings.reduce((total, value) => total + value, 0)
      : null;

  return {
    humedadSuperficial: hourlyValue("soil_moisture_0_to_1cm"),
    humedadProfunda: hourlyValue("soil_moisture_3_to_9cm"),
    temperaturaSuelo: hourlyValue("soil_temperature_6cm"),
    lluvia24h: rainfall24h,
  };
}

export async function obtenerClimaYSuelo(lugar, signal) {
  const forecast = await solicitarJson(crearUrlPronostico(lugar), signal);
  if (!forecast.current) {
    throw new Error("La respuesta no incluye las condiciones meteorológicas actuales.");
  }

  let suelo;
  try {
    suelo = leerDatosSuelo(forecast);
  } catch {
    suelo = {
      humedadSuperficial: null,
      humedadProfunda: null,
      temperaturaSuelo: null,
      lluvia24h: null,
    };
  }

  return { clima: forecast.current, suelo };
}
