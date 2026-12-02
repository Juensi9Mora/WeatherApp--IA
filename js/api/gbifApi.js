import { solicitarJson } from "./httpClient.js";

function crearCajasGeograficas(lugar) {
  const offset = 0.35;
  const south = Math.max(-90, lugar.latitude - offset);
  const north = Math.min(90, lugar.latitude + offset);
  const west = lugar.longitude - offset;
  const east = lugar.longitude + offset;

  // ±0,35° son unos 39 km norte-sur; el ancho este-oeste disminuye en latitudes altas.
  // El cruce del antimeridiano se resuelve en dos cajas de longitud válidas.
  let longitudeRanges;
  if (west < -180) {
    longitudeRanges = [
      [west + 360, 180],
      [-180, east],
    ];
  } else if (east > 180) {
    longitudeRanges = [
      [west, 180],
      [-180, east - 360],
    ];
  } else {
    longitudeRanges = [[west, east]];
  }

  return longitudeRanges.map(([minimum, maximum]) => ({
    latitude: `${south},${north}`,
    longitude: `${minimum},${maximum}`,
  }));
}

export async function buscarPlantasCercanas(lugar, signal) {
  const boxes = crearCajasGeograficas(lugar);
  const responses = await Promise.all(
    boxes.map((box) => {
      const url = new URL("https://api.gbif.org/v1/occurrence/search");
      url.search = new URLSearchParams({
        decimalLatitude: box.latitude,
        decimalLongitude: box.longitude,
        kingdomKey: "6",
        hasCoordinate: "true",
        limit: "25",
      }).toString();
      return solicitarJson(url, signal);
    }),
  );

  const uniqueSpecies = new Map();
  responses
    .flatMap((response) => response.results || [])
    .filter((record) => record.species && record.family)
    .forEach((record) => {
      const key = String(
        record.speciesKey || record.acceptedTaxonKey || record.species,
      );
      if (!uniqueSpecies.has(key)) {
        uniqueSpecies.set(key, {
          nombreCientifico: record.species,
          nombreComun: record.vernacularName || "",
          familia: record.family,
        });
      }
    });

  return [...uniqueSpecies.values()].slice(0, 3);
}
