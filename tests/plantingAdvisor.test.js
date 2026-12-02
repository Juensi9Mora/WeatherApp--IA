import assert from "node:assert/strict";
import test from "node:test";
import { diagnosticarPlantacion } from "../js/domain/plantingAdvisor.js";

test("devuelve un estado desconocido si los datos del suelo son nulos", () => {
  assert.deepEqual(diagnosticarPlantacion(null), {
    estado: "Sin datos suficientes",
    clase: "unknown",
    resumen:
      "No hay observaciones completas de humedad, temperatura y lluvia para orientar la decisión.",
  });
});

test("clasifica condiciones adecuadas como ideales para plantar", () => {
  const resultado = diagnosticarPlantacion({
    humedadSuperficial: 0.25,
    humedadProfunda: 0.3,
    temperaturaSuelo: 20,
    lluvia24h: 12,
  });

  assert.equal(resultado.clase, "ideal");
});

test("clasifica la lluvia intensa como crítica", () => {
  const resultado = diagnosticarPlantacion({
    humedadSuperficial: 0.3,
    humedadProfunda: 0.3,
    temperaturaSuelo: 20,
    lluvia24h: 61,
  });

  assert.equal(resultado.clase, "critical");
});
