import { buscarPlantasCercanas } from "./api/gbifApi.js";
import {
  buscarLugarCiudad,
  obtenerClimaYSuelo,
} from "./api/openMeteoApi.js";
import { ZONAS_CRITICAS } from "./config/criticalZones.js";
import { inicializarEscenaClima, actualizarEscenaClima } from "./scene/weatherScene.js";
import { crearVistaClima } from "./ui/weatherView.js";
import { validarZonaCritica } from "./validators/locationValidators.js";

const TIEMPO_LIMITE_MS = 10_000;
const vista = crearVistaClima(document, actualizarEscenaClima);
document.querySelector(".eco-analysis")?.setAttribute("hidden", "");
document.querySelector(".biodiversity-card")?.setAttribute("hidden", "");
let controladorActivo = null;

async function consultarLugar(obtenerLugar, zonaCritica = null) {
  controladorActivo?.abort();
  const controlador = new AbortController();
  controladorActivo = controlador;
  const temporizador = window.setTimeout(
    () => controlador.abort(),
    TIEMPO_LIMITE_MS,
  );
  vista.mostrarCarga();

    try {
    const lugar = await obtenerLugar(controlador.signal);
    const esZonaCritica = Boolean(zonaCritica);

    // Solo consulta suelo y flora GBIF cuando se selecciona una Zona Crítica Global
    const [resultadoClima, resultadoFlora] = await Promise.allSettled([
      obtenerClimaYSuelo(lugar, controlador.signal),
      esZonaCritica
        ? buscarPlantasCercanas(lugar, controlador.signal)
        : Promise.resolve([]),
    ]);

    if (controlador.signal.aborted) {
      throw new Error("La consulta tardó demasiado. Inténtalo otra vez.");
    }
    if (resultadoClima.status === "rejected") {
      throw resultadoClima.reason;
    }

    // Ocultar o mostrar en el DOM las tarjetas de suelo y biodiversidad
    const tarjetaSuelo = document.querySelector(".eco-analysis");
    const tarjetaFlora = document.querySelector(".biodiversity-card");
    if (tarjetaSuelo) tarjetaSuelo.hidden = !esZonaCritica;
    if (tarjetaFlora) tarjetaFlora.hidden = !esZonaCritica;

    vista.renderizarResultado({
      lugar,
      clima: resultadoClima.value.clima,
      suelo: esZonaCritica ? resultadoClima.value.suelo : null,
      especies:
        esZonaCritica && resultadoFlora.status === "fulfilled"
          ? resultadoFlora.value
          : [],
      errorFlora:
        esZonaCritica && resultadoFlora.status === "rejected"
          ? resultadoFlora.reason.message
          : "",
      zonaCritica,
    });

    // Sincroniza explícitamente la escena 3D con el estado de zona crítica
    actualizarEscenaClima({
      weather_code: resultadoClima.value.clima.weather_code,
      wind_speed_10m: resultadoClima.value.clima.wind_speed_10m,
      soil_moisture_3_to_9cm: resultadoClima.value.suelo?.humedadMedia,
      latitude: lugar.latitude,
      longitude: lugar.longitude,
      esZonaCritica,
    });
  } catch (error) {
    if (controladorActivo !== controlador) {
      return;
    }
    const mensaje =
      error instanceof Error
        ? error.message
        : "No se pudo completar la consulta. Inténtalo de nuevo.";
    vista.mostrarError(mensaje);
  } finally {
    window.clearTimeout(temporizador);
    if (controladorActivo === controlador) {
      controladorActivo = null;
      vista.finalizarConsulta();
    }
  }
}

vista.formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const nombreCiudad = vista.campoCiudad.value;
  const codigoPais = vista.selectorPais.value;

  void consultarLugar((signal) =>
    buscarLugarCiudad(nombreCiudad, codigoPais, vista.paises, signal),
  );
});

vista.botonZona.addEventListener("click", () => {
  try {
    const zonaCritica = validarZonaCritica(
      vista.selectorZona.value,
      ZONAS_CRITICAS,
    );
    const lugar = {
      name: zonaCritica.nombre,
      country: zonaCritica.pais,
      country_code: zonaCritica.codigoPais,
      latitude: zonaCritica.latitud,
      longitude: zonaCritica.longitud,
    };
    void consultarLugar(() => lugar, zonaCritica);
  } catch (error) {
    vista.mostrarError(
      error instanceof Error
        ? error.message
        : "Selecciona un ecosistema válido.",
    );
  }
});

window.addEventListener(
  "pagehide",
  () => controladorActivo?.abort(),
  { once: true },
);

inicializarEscenaClima().catch((error) => {
  console.error("La escena 3D del clima no pudo iniciarse.", error);
});
