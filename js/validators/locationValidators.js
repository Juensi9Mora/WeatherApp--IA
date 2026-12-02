export function validarBusquedaCiudad(nombreCiudad, codigoPais, paises) {
  const ciudad = nombreCiudad.trim();
  const pais = codigoPais.trim().toUpperCase();

  if (!ciudad) {
    throw new Error("Escribe el nombre de una ciudad para continuar.");
  }
  if (pais && !paises.some((opcion) => opcion.codigo === pais)) {
    throw new Error("Selecciona un país válido de la lista.");
  }

  return { ciudad, pais };
}

export function validarZonaCritica(clave, zonas) {
  const zona = zonas[clave];
  if (!zona) {
    throw new Error("Selecciona un ecosistema de la lista.");
  }
  return zona;
}
