export async function solicitarJson(url, signal) {
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) {
      throw new Error(`El servicio respondió con un error (${response.status}).`);
    }

    const data = await response.json();
    if (data.error) {
      throw new Error(data.reason || "El servicio rechazó la consulta.");
    }
    return data;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("La consulta tardó demasiado. Inténtalo otra vez.");
    }
    throw error;
  }
}
