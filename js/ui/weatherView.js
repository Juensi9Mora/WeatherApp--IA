import { DESCRIPCIONES_CLIMA } from "../config/weatherDescriptions.js";
import { diagnosticarPlantacion } from "../domain/plantingAdvisor.js";

function obtenerElemento(documento, selector) {
  const elemento = documento.querySelector(selector);
  if (!elemento) {
    throw new Error(`Falta el elemento requerido ${selector} en index.html.`);
  }
  return elemento;
}

function formatearValor(valor, decimales = 1) {
  return Number.isFinite(valor) ? valor.toFixed(decimales) : "Sin dato";
}

export function crearVistaClima(documento, actualizarEscenaClima) {
  const formulario = obtenerElemento(documento, "#city-form");
  const selectorPais = obtenerElemento(documento, "#country-select");
  const selectorZona = obtenerElemento(documento, "#critical-zone-select");
  const botonBusqueda = obtenerElemento(
    documento,
    '#city-form button[type="submit"]',
  );
  const botonZona = obtenerElemento(documento, "#critical-zone-button");
  const mensajeEstado = obtenerElemento(documento, "#status");
  const mensajeError = obtenerElemento(documento, "#error");
  const tarjetaClima = obtenerElemento(documento, "#weather-card");
  const panelDiagnostico = obtenerElemento(
    documento,
    "#planting-diagnosis",
  );
  const panelBiodiversidad = obtenerElemento(
    documento,
    "#biodiversity-card",
  );
  const mensajeBiodiversidad = obtenerElemento(
    documento,
    "#biodiversity-status",
  );
  const listaEspecies = obtenerElemento(documento, "#species-list");

  const paises = Array.from(selectorPais.options)
    .filter((opcion) => opcion.value)
    .map((opcion) => ({
      codigo: opcion.value.toUpperCase(),
      nombre: opcion.textContent.trim(),
    }));

  function mostrarCarga() {
    tarjetaClima.hidden = true;
    panelDiagnostico.hidden = true;
    panelBiodiversidad.hidden = true;
    mensajeError.hidden = true;
    mensajeError.textContent = "";
    mensajeBiodiversidad.textContent = "";
    listaEspecies.replaceChildren();
    mensajeEstado.textContent =
      "Consultando clima, suelo y registros de plantas…";
    formulario.setAttribute("aria-busy", "true");
    botonBusqueda.disabled = true;
    botonZona.disabled = true;
  }

  function mostrarError(mensaje) {
    mensajeEstado.textContent = "";
    mensajeError.textContent = mensaje;
    mensajeError.hidden = false;
  }

  function mostrarDiagnostico(suelo, zonaCritica) {
    const datosSuelo = suelo ?? {};
    obtenerElemento(documento, "#soil-moisture-surface").textContent =
      formatearValor(datosSuelo.humedadSuperficial, 3);
    obtenerElemento(documento, "#soil-moisture-root").textContent =
      formatearValor(datosSuelo.humedadProfunda, 3);
    obtenerElemento(documento, "#soil-temperature").textContent =
      formatearValor(datosSuelo.temperaturaSuelo);
    obtenerElemento(documento, "#rain-24h").textContent =
      formatearValor(datosSuelo.lluvia24h);

    const diagnostico = diagnosticarPlantacion(suelo);
    const estado = obtenerElemento(documento, "#planting-status");
    estado.textContent = diagnostico.estado;
    estado.className = `planting-status planting-status--${diagnostico.clase}`;
    obtenerElemento(documento, "#planting-summary").textContent =
      diagnostico.resumen;

    const riesgo = obtenerElemento(documento, "#ecosystem-risk");
    riesgo.hidden = !zonaCritica;
    riesgo.textContent = zonaCritica
      ? `${zonaCritica.amenaza}. ${zonaCritica.proteccion}.`
      : "";
    panelDiagnostico.hidden = false;
  }

  function mostrarEspecies(especies, errorFlora) {
    listaEspecies.replaceChildren();
    if (errorFlora) {
      mensajeBiodiversidad.textContent =
        `No fue posible consultar GBIF: ${errorFlora}`;
      panelBiodiversidad.hidden = false;
      return;
    }

    if (!especies.length) {
      mensajeBiodiversidad.textContent =
        "GBIF no devolvió registros de plantas identificables para esta zona.";
      panelBiodiversidad.hidden = false;
      return;
    }

    const fragmento = documento.createDocumentFragment();
    especies.forEach((especie) => {
      const elemento = documento.createElement("li");
      const nombreCientifico = documento.createElement("em");
      nombreCientifico.textContent = especie.nombreCientifico;
      elemento.append(nombreCientifico);

      if (especie.nombreComun) {
        const nombreComun = documento.createElement("span");
        nombreComun.className = "species-list__common";
        nombreComun.textContent = especie.nombreComun;
        elemento.append(nombreComun);
      }

      const familia = documento.createElement("span");
      familia.className = "species-list__family";
      familia.textContent = `Familia: ${especie.familia}`;
      elemento.append(familia);
      fragmento.append(elemento);
    });

    listaEspecies.append(fragmento);
    mensajeBiodiversidad.textContent =
      `Hasta ${especies.length} especies únicas registradas en el área consultada.`;
    panelBiodiversidad.hidden = false;
  }

  function renderizarResultado({
    lugar,
    clima,
    suelo,
    especies,
    errorFlora,
    zonaCritica,
  }) {
    const nombrePais =
      zonaCritica?.pais ||
      paises.find(
        ({ codigo }) => codigo === lugar.country_code?.toUpperCase(),
      )?.nombre ||
      lugar.country ||
      "País no disponible";
    const descripcion =
      DESCRIPCIONES_CLIMA[clima.weather_code] || "Condición no disponible";

    obtenerElemento(documento, "#location").textContent =
      `${zonaCritica?.nombre || lugar.name}, ${nombrePais}`;
    obtenerElemento(documento, "#condition").textContent = descripcion;
    obtenerElemento(documento, "#temperature").textContent =
      Math.round(clima.temperature_2m);
    obtenerElemento(documento, "#wind").textContent =
      Math.round(clima.wind_speed_10m);
    obtenerElemento(documento, "#humidity").textContent =
      clima.relative_humidity_2m;

    if (zonaCritica) {
      mostrarDiagnostico(suelo, zonaCritica);
      mostrarEspecies(especies ?? [], errorFlora ?? "");
    } else {
      panelDiagnostico.hidden = true;
      panelBiodiversidad.hidden = true;
      obtenerElemento(documento, "#ecosystem-risk").hidden = true;
      listaEspecies.replaceChildren();
    }

    actualizarEscenaClima(clima.weather_code);
    mensajeEstado.textContent = "";
    mensajeError.textContent = "";
    mensajeError.hidden = true;
    tarjetaClima.hidden = false;
  }

  function finalizarConsulta() {
    formulario.removeAttribute("aria-busy");
    botonBusqueda.disabled = false;
    botonZona.disabled = false;
  }

  return {
    botonBusqueda,
    botonZona,
    campoCiudad: obtenerElemento(documento, "#city-input"),
    formulario,
    paises,
    selectorPais,
    selectorZona,
    finalizarConsulta,
    mostrarCarga,
    mostrarError,
    renderizarResultado,
  };
}
