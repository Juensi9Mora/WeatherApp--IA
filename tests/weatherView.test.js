import assert from "node:assert/strict";
import test from "node:test";
import { crearVistaClima } from "../js/ui/weatherView.js";

function crearElemento(overrides = {}) {
  return {
    children: [],
    className: "",
    disabled: false,
    hidden: true,
    textContent: "",
    append(...nodes) {
      nodes.forEach((node) => {
        if (node.isFragment) this.children.push(...node.children);
        else this.children.push(node);
      });
    },
    replaceChildren(...nodes) {
      this.children = [];
      this.textContent = "";
      this.append(...nodes);
    },
    setAttribute() {},
    removeAttribute() {},
    ...overrides,
  };
}

function crearVistaDePrueba() {
  const selectPais = crearElemento({
    options: [
      { value: "", textContent: "Todos los países" },
      { value: "CO", textContent: "Colombia" },
    ],
  });
  const elementos = new Map([
    ["#city-form", crearElemento()],
    ["#country-select", selectPais],
    ["#critical-zone-select", crearElemento()],
    ['#city-form button[type="submit"]', crearElemento()],
    ["#critical-zone-button", crearElemento()],
    ["#status", crearElemento()],
    ["#error", crearElemento()],
    ["#weather-card", crearElemento()],
    ["#planting-diagnosis", crearElemento()],
    ["#biodiversity-card", crearElemento()],
    ["#biodiversity-status", crearElemento()],
    ["#species-list", crearElemento()],
    ["#city-input", crearElemento()],
    ["#location", crearElemento()],
    ["#condition", crearElemento()],
    ["#temperature", crearElemento()],
    ["#wind", crearElemento()],
    ["#humidity", crearElemento()],
    ["#soil-moisture-surface", crearElemento()],
    ["#soil-moisture-root", crearElemento()],
    ["#soil-temperature", crearElemento()],
    ["#rain-24h", crearElemento()],
    ["#planting-status", crearElemento()],
    ["#planting-summary", crearElemento()],
    ["#ecosystem-risk", crearElemento()],
  ]);
  const documento = {
    querySelector(selector) {
      return elementos.get(selector) ?? null;
    },
    createElement() {
      return crearElemento();
    },
    createDocumentFragment() {
      return crearElemento({ isFragment: true });
    },
  };
  const actualizacionesEscena = [];
  const vista = crearVistaClima(documento, (codigo) =>
    actualizacionesEscena.push(codigo),
  );

  return { elementos, vista, actualizacionesEscena };
}

const clima = {
  weather_code: 0,
  temperature_2m: 22,
  wind_speed_10m: 8,
  relative_humidity_2m: 60,
};

test("renderiza el clima de ciudad sin datos de suelo", () => {
  const { elementos, vista, actualizacionesEscena } = crearVistaDePrueba();

  vista.renderizarResultado({
    lugar: { name: "Bogotá", country_code: "CO" },
    clima,
    suelo: null,
    especies: [],
    errorFlora: "",
    zonaCritica: null,
  });

  assert.equal(elementos.get("#weather-card").hidden, false);
  assert.equal(elementos.get("#location").textContent, "Bogotá, Colombia");
  assert.equal(elementos.get("#planting-diagnosis").hidden, true);
  assert.equal(elementos.get("#biodiversity-card").hidden, true);
  assert.deepEqual(actualizacionesEscena, [0]);
});

test("limpia los datos de zona crítica al cambiar a una ciudad", () => {
  const { elementos, vista } = crearVistaDePrueba();
  const zonaCritica = {
    nombre: "Bosque seco",
    pais: "Colombia",
    amenaza: "Amenaza alta",
    proteccion: "Protección parcial",
  };

  vista.renderizarResultado({
    lugar: { name: zonaCritica.nombre, country_code: "CO" },
    clima,
    suelo: {
      humedadSuperficial: 0.25,
      humedadProfunda: 0.3,
      temperaturaSuelo: 20,
      lluvia24h: 12,
    },
    especies: [{ nombreCientifico: "Especie de prueba", familia: "Plantae" }],
    errorFlora: "",
    zonaCritica,
  });
  vista.renderizarResultado({
    lugar: { name: "Bogotá", country_code: "CO" },
    clima,
    suelo: null,
    especies: [],
    errorFlora: "",
    zonaCritica: null,
  });

  assert.equal(elementos.get("#planting-diagnosis").hidden, true);
  assert.equal(elementos.get("#ecosystem-risk").hidden, true);
  assert.equal(elementos.get("#biodiversity-card").hidden, true);
  assert.equal(elementos.get("#species-list").children.length, 0);
});

test("renderiza una zona crítica aunque no haya datos de suelo", () => {
  const { elementos, vista } = crearVistaDePrueba();
  const zonaCritica = {
    nombre: "Bosque seco",
    pais: "Colombia",
    amenaza: "Amenaza alta",
    proteccion: "Protección parcial",
  };

  vista.renderizarResultado({
    lugar: { name: zonaCritica.nombre, country_code: "CO" },
    clima,
    suelo: null,
    especies: [],
    errorFlora: "",
    zonaCritica,
  });

  assert.equal(elementos.get("#planting-diagnosis").hidden, false);
  assert.equal(
    elementos.get("#planting-status").textContent,
    "Sin datos suficientes",
  );
  assert.equal(elementos.get("#soil-moisture-surface").textContent, "Sin dato");
  assert.equal(
    elementos.get("#ecosystem-risk").textContent,
    "Amenaza alta. Protección parcial.",
  );
  assert.equal(elementos.get("#biodiversity-card").hidden, false);
});
