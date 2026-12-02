// Estos rangos son orientativos; la especie, el suelo y la estación requieren evaluación local.
export function diagnosticarPlantacion(soil) {
  const {
    humedadSuperficial,
    humedadProfunda,
    temperaturaSuelo,
    lluvia24h,
  } = soil ?? {};
  if (
    !Number.isFinite(humedadSuperficial) ||
    !Number.isFinite(humedadProfunda) ||
    !Number.isFinite(temperaturaSuelo) ||
    !Number.isFinite(lluvia24h)
  ) {
    return {
      estado: "Sin datos suficientes",
      clase: "unknown",
      resumen:
        "No hay observaciones completas de humedad, temperatura y lluvia para orientar la decisión.",
    };
  }

  const humedadAdecuada =
    humedadSuperficial >= 0.2 && humedadProfunda >= 0.2;
  const temperaturaAdecuada =
    temperaturaSuelo >= 10 && temperaturaSuelo <= 30;
  const lluviaModerada = lluvia24h >= 1 && lluvia24h <= 35;
  if (humedadAdecuada && temperaturaAdecuada && lluviaModerada) {
    return {
      estado: "Ideal para plantar",
      clase: "ideal",
      resumen:
        "La humedad de ambas capas, la temperatura del suelo y la lluvia reciente son favorables en este momento.",
    };
  }

  const humedadMinima =
    humedadSuperficial >= 0.12 && humedadProfunda >= 0.12;
  const temperaturaTolerable =
    temperaturaSuelo >= 5 && temperaturaSuelo <= 35;
  if (humedadMinima && temperaturaTolerable && lluvia24h <= 60) {
    return {
      estado: "Moderado",
      clase: "moderate",
      resumen:
        "Hay condiciones parciales; revisa la humedad local y las necesidades de la especie antes de plantar.",
    };
  }

  return {
    estado: "Crítico",
    clase: "critical",
    resumen:
      lluvia24h > 60
        ? "La lluvia reciente es muy intensa; espera a que el suelo drene y consulta orientación local."
        : "La humedad o temperatura del suelo está fuera del rango orientativo para plantar ahora.",
  };
}
