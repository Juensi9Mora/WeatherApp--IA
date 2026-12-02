const URL_THREE_JS =
  "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";
const preferenciasMovimientoReducido = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
);

let motorVisual = null;
let estadoPendiente = {
  codigo: 3,
  viento: 12,
  humedadSuelo: 0.32,
  lat: null,
  lon: null,
  esZonaCritica: false,
};

function crearTexturaGloboOscuro(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#040914";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= canvas.width; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  const continentes = [
    [
      [118, 93], [168, 63], [230, 72], [275, 113], [262, 155], [229, 174],
      [217, 215], [185, 241], [161, 206], [133, 188], [112, 145],
    ],
    [
      [248, 247], [286, 263], [310, 307], [300, 360], [279, 416], [258, 390],
      [248, 333], [235, 291],
    ],
    [[435, 105], [470, 88], [499, 103], [510, 132], [490, 151], [455, 143]],
    [
      [449, 161], [482, 150], [513, 178], [524, 222], [506, 272], [486, 323],
      [463, 285], [450, 239], [431, 194],
    ],
    [
      [519, 108], [573, 83], [638, 91], [690, 125], [735, 141], [782, 173],
      [759, 213], [708, 222], [672, 200], [630, 224], [589, 192], [551, 185],
    ],
    [
      [696, 253], [739, 230], [777, 246], [794, 283], [775, 316], [750, 305],
      [729, 275],
    ],
    [[802, 317], [847, 292], [885, 308], [891, 342], [858, 361], [826, 346]],
    [[368, 86], [391, 58], [420, 73], [414, 102]],
  ];

  continentes.forEach((puntos) => {
    ctx.beginPath();
    puntos.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = "#0e2442";
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  const textura = new THREE.CanvasTexture(canvas);
  textura.colorSpace = THREE.SRGBColorSpace;
  return textura;
}

function coordenadasAVector3(THREE, lat, lon, radio) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radio * Math.sin(phi) * Math.cos(theta),
    radio * Math.cos(phi),
    radio * Math.sin(phi) * Math.sin(theta)
  );
}

function obtenerEstiloClima(weatherCode) {
  if (weatherCode === 0 || weatherCode === 1) {
    return { colorViento: "#38bdf8", velocidad: 0.9, tormenta: false };
  }
  if (weatherCode === 71 || weatherCode === 73 || weatherCode === 75 || weatherCode === 77 || weatherCode === 85 || weatherCode === 86) {
    return { colorViento: "#e2e8f0", velocidad: 1.2, tormenta: false };
  }
  if (weatherCode >= 95 && weatherCode <= 99) {
    return { colorViento: "#f97316", velocidad: 2.3, tormenta: true };
  }
  if (
    (weatherCode >= 51 && weatherCode <= 67) ||
    (weatherCode >= 80 && weatherCode <= 82)
  ) {
    return { colorViento: "#34d399", velocidad: 1.6, tormenta: true };
  }
  return { colorViento: "#7dd3fc", velocidad: 1.1, tormenta: false };
}

function crearArbolProcedural(THREE, indice, escala, x, z) {
  const arbol = new THREE.Group();
  arbol.position.set(x, 0.08, z);
  arbol.scale.setScalar(escala);

  const tronco = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.055, 0.34, 8),
    new THREE.MeshStandardMaterial({ color: "#4a3525", roughness: 0.9 })
  );
  tronco.position.y = 0.17;
  arbol.add(tronco);

  const matCopa = new THREE.MeshStandardMaterial({
    color: "#10b981",
    emissive: "#064e3b",
    emissiveIntensity: 0.45,
    roughness: 0.75,
  });

  const niveles = [
    { r: 0.24, h: 0.36, y: 0.42 },
    { r: 0.19, h: 0.3, y: 0.6 },
    { r: 0.13, h: 0.24, y: 0.76 },
  ];

  niveles.forEach((n) => {
    const cono = new THREE.Mesh(new THREE.ConeGeometry(n.r, n.h, 7), matCopa);
    cono.position.y = n.y;
    cono.userData = { indiceEspecie: indice, grupoArbol: arbol, matCopa };
    arbol.add(cono);
  });

  arbol.userData = { indiceEspecie: indice, matCopa };
  return arbol;
}
export function actualizarEscenaClima(datos) {
  if (typeof datos === "number") {
    estadoPendiente.codigo = datos;
    const bloqueRiesgo = document.querySelector(".ecosystem-risk");
    estadoPendiente.esZonaCritica = Boolean(
      bloqueRiesgo && !bloqueRiesgo.hidden && bloqueRiesgo.textContent.trim()
    );
  } else if (datos && typeof datos === "object") {
    const code = Number(
      datos.weather_code ?? datos.weatherCode ?? estadoPendiente.codigo
    );
    if (Number.isFinite(code)) estadoPendiente.codigo = code;

    const viento = Number(datos.wind_speed_10m ?? datos.windSpeed);
    if (Number.isFinite(viento)) estadoPendiente.viento = viento;

    const humedad = Number(datos.soil_moisture_3_to_9cm ?? datos.soilMoisture);
    if (Number.isFinite(humedad)) estadoPendiente.humedadSuelo = humedad;

    const lat = Number(datos.latitude);
    const lon = Number(datos.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lon)) {
      estadoPendiente.lat = lat;
      estadoPendiente.lon = lon;
    }

    if (typeof datos.esZonaCritica === "boolean") {
      estadoPendiente.esZonaCritica = datos.esZonaCritica;
    } else {
      const bloqueRiesgo = document.querySelector(".ecosystem-risk");
      estadoPendiente.esZonaCritica = Boolean(
        bloqueRiesgo && !bloqueRiesgo.hidden && bloqueRiesgo.textContent.trim()
      );
    }
  }

  motorVisual?.actualizar(estadoPendiente);
}

export async function inicializarEscenaClima() {
  const canvas = document.querySelector("#escena-clima");
  if (!canvas) {
    throw new Error("No se encontró el canvas de la escena climática.");
  }

  const THREE = await import(URL_THREE_JS);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2("#050a14", 0.06);

  const canvasBounds = canvas.getBoundingClientRect();
  const camera = new THREE.PerspectiveCamera(
    45,
    Math.max(canvasBounds.width, 1) / Math.max(canvasBounds.height, 1),
    0.1,
    100
  );
  let zoomObjetivo = 4.6;
  camera.position.set(0, 0.15, zoomObjetivo);

  const ambientLight = new THREE.AmbientLight("#8ab4f8", 1.7);
  const directionalLight = new THREE.DirectionalLight("#ffd6a5", 2.3);
  directionalLight.position.set(5, 6, 5);
  scene.add(ambientLight, directionalLight);

  // El globo se desplaza a la derecha y queda recortado por el canvas del contenido.
  const globoGrupo = new THREE.Group();
  const radioGlobo = 1.45;
  const matTierra = new THREE.MeshPhongMaterial({
    map: crearTexturaGloboOscuro(THREE),
    emissive: new THREE.Color("#0a2745"),
    specular: new THREE.Color("#38bdf8"),
    shininess: 28,
    transparent: true,
    opacity: 0.62,
  });
  const esferaTierra = new THREE.Mesh(
    new THREE.SphereGeometry(radioGlobo, 64, 64),
    matTierra
  );
  globoGrupo.add(esferaTierra);

  const totalParticulasViento = 750;
  const posViento = new Float32Array(totalParticulasViento * 3);
  for (let i = 0; i < totalParticulasViento; i += 1) {
    const r = radioGlobo + 0.03 + Math.random() * 0.15;
    const u = Math.random() * Math.PI * 2;
    const v = Math.acos(2 * Math.random() - 1);
    posViento[i * 3] = r * Math.sin(v) * Math.cos(u);
    posViento[i * 3 + 1] = r * Math.cos(v);
    posViento[i * 3 + 2] = r * Math.sin(v) * Math.sin(u);
  }
  const geoViento = new THREE.BufferGeometry();
  geoViento.setAttribute("position", new THREE.BufferAttribute(posViento, 3));
  const matViento = new THREE.PointsMaterial({
    color: new THREE.Color("#38bdf8"),
    size: 0.017,
    transparent: true,
    opacity: 0.55,
  });
  const sistemaViento = new THREE.Points(geoViento, matViento);
  globoGrupo.add(sistemaViento);

  const pinGrupo = new THREE.Group();
  pinGrupo.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 14, 14),
      new THREE.MeshBasicMaterial({ color: "#f1b77a" })
    )
  );
  pinGrupo.visible = false;
  globoGrupo.add(pinGrupo);
  scene.add(globoGrupo);

  // El bosque aparece a la izquierda únicamente para una zona crítica activa.
  const dioramaGrupo = new THREE.Group();
  dioramaGrupo.visible = false;
  let consultaForestalActiva = false;

  const baseIsla = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.58, 0.22, 12),
    new THREE.MeshStandardMaterial({
      color: "#162436",
      roughness: 0.9,
      metalness: 0.1,
    })
  );
  const capaSuelo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.93, 0.92, 0.05, 12),
    new THREE.MeshStandardMaterial({ color: "#0f3d32", roughness: 0.85 })
  );
  capaSuelo.position.y = 0.11;
  dioramaGrupo.add(baseIsla, capaSuelo);

  const arboles = [
    crearArbolProcedural(THREE, 0, 1.05, -0.44, 0.16),
    crearArbolProcedural(THREE, 1, 0.9, 0.44, 0.16),
    crearArbolProcedural(THREE, 2, 1.15, 0.0, -0.26),
  ];
  arboles.forEach((a) => dioramaGrupo.add(a));
  const numLuciernagas = 45;
  const posLuciernagas = new Float32Array(numLuciernagas * 3);
  for (let i = 0; i < numLuciernagas; i += 1) {
    posLuciernagas[i * 3] = (Math.random() - 0.5) * 1.5;
    posLuciernagas[i * 3 + 1] = 0.2 + Math.random() * 0.95;
    posLuciernagas[i * 3 + 2] = (Math.random() - 0.5) * 1.5;
  }
  const geoLuciernagas = new THREE.BufferGeometry();
  geoLuciernagas.setAttribute(
    "position",
    new THREE.BufferAttribute(posLuciernagas, 3)
  );
  const matLuciernagas = new THREE.PointsMaterial({
    color: "#ffd6a5",
    size: 0.03,
    transparent: true,
    opacity: 0.95,
  });
  const luciernagas = new THREE.Points(geoLuciernagas, matLuciernagas);
  dioramaGrupo.add(luciernagas);

  const aves = [];
  const matAve = new THREE.MeshBasicMaterial({
    color: "#f7f5ef",
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 3; i += 1) {
    const ave = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 3), matAve);
    ave.rotation.z = Math.PI / 2;
    dioramaGrupo.add(ave);
    aves.push({
      malla: ave,
      angulo: (i * Math.PI * 2) / 3,
      radio: 0.52 + i * 0.12,
      altura: 0.82 + i * 0.12,
    });
  }

  scene.add(dioramaGrupo);

  const tooltip = document.createElement("div");
  tooltip.className = "tooltip-bosque-3d";
  tooltip.hidden = true;
  document.body.appendChild(tooltip);

  const raycaster = new THREE.Raycaster();
  const puntero = new THREE.Vector2();
  let arbolSeleccionado = null;

  function obtenerNombreEspecieDOM(indice) {
    const items = document.querySelectorAll(".species-list li");
    const item = items[indice];
    if (!item) return `Especie nativa #${indice + 1}`;
    const nombreCientifico = item.querySelector("em")?.textContent || "";
    return `Especie #${indice + 1}: ${nombreCientifico}`;
  }

  function resaltarEspecieEnDOM(indice) {
    const items = document.querySelectorAll(".species-list li");
    items.forEach((li, idx) => {
      li.classList.toggle("is-highlighted-3d", idx === indice);
    });
    if (items[indice]) {
      items[indice].scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  let arrastrando = false;
  let seMovio = false;
  let punteroPrevio = { x: 0, y: 0 };
  let rotacionObjetivo = { x: 0.2, y: -1.35 };
  let rotacionActual = { x: 0.2, y: -1.35 };
  let factorVelocidad = 1.0;
  let animationId = 0;

  canvas.addEventListener("pointerdown", (e) => {
    arrastrando = true;
    seMovio = false;
    punteroPrevio = { x: e.clientX, y: e.clientY };
    actualizarPosicionPuntero(e);
    if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
  });

  function actualizarPosicionPuntero(evento) {
    const limites = canvas.getBoundingClientRect();
    puntero.x = ((evento.clientX - limites.left) / limites.width) * 2 - 1;
    puntero.y = -((evento.clientY - limites.top) / limites.height) * 2 + 1;
  }

  window.addEventListener("pointermove", (e) => {
    actualizarPosicionPuntero(e);

    if (arrastrando) {
      const dx = e.clientX - punteroPrevio.x;
      const dy = e.clientY - punteroPrevio.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) seMovio = true;
      rotacionObjetivo.y += dx * 0.0065;
      rotacionObjetivo.x = Math.max(
        -1.1,
        Math.min(1.1, rotacionObjetivo.x + dy * 0.0065)
      );
      punteroPrevio = { x: e.clientX, y: e.clientY };
      tooltip.hidden = true;
      return;
    }

    if (!dioramaGrupo.visible) {
      canvas.style.cursor = "grab";
      tooltip.hidden = true;
      return;
    }

    raycaster.setFromCamera(puntero, camera);
    const intersecciones = raycaster.intersectObjects(arboles, true);
    if (
      intersecciones.length > 0 &&
      intersecciones[0].object.userData.indiceEspecie !== undefined
    ) {
      const idx = intersecciones[0].object.userData.indiceEspecie;
      canvas.style.cursor = "pointer";
      tooltip.textContent = obtenerNombreEspecieDOM(idx);
      tooltip.style.left = `${e.clientX}px`;
      tooltip.style.top = `${e.clientY}px`;
      tooltip.hidden = false;
    } else {
      canvas.style.cursor = "grab";
      tooltip.hidden = true;
    }
  });

  window.addEventListener("pointerup", (e) => {
    actualizarPosicionPuntero(e);
    if (arrastrando && !seMovio && dioramaGrupo.visible) {
      raycaster.setFromCamera(puntero, camera);
      const intersecciones = raycaster.intersectObjects(arboles, true);
      if (
        intersecciones.length > 0 &&
        intersecciones[0].object.userData.indiceEspecie !== undefined
      ) {
        const idx = intersecciones[0].object.userData.indiceEspecie;
        arbolSeleccionado = idx;
        arboles.forEach((arb, i) => {
          arb.userData.matCopa.emissiveIntensity = i === idx ? 0.95 : 0.4;
        });
        resaltarEspecieEnDOM(idx);
      }
    }
    arrastrando = false;
  });

  canvas.addEventListener("pointercancel", () => {
    arrastrando = false;
    tooltip.hidden = true;
  });

  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      zoomObjetivo = Math.max(
        2.8,
        Math.min(6.4, zoomObjetivo + e.deltaY * 0.0018)
      );
    },
    { passive: false }
  );

  function actualizar(estado) {
    const estilo = obtenerEstiloClima(estado.codigo);
    matViento.color.set(estilo.colorViento);

    const velocidadReal = Number.isFinite(estado.viento)
      ? estado.viento / 14
      : 1;
    factorVelocidad = Math.max(
      0.6,
      Math.min(2.8, estilo.velocidad * velocidadReal)
    );

    const hayConsulta =
      Number.isFinite(estado.lat) && Number.isFinite(estado.lon);
    consultaForestalActiva = Boolean(estado.esZonaCritica);
    dioramaGrupo.visible = consultaForestalActiva;

    if (hayConsulta) {
      matTierra.opacity = 0.72;
      matViento.opacity = 0.7;
    }

    const humedad = Number(estado.humedadSuelo);
    let colorFollaje = "#10b981";
    let colorSuelo = "#0f3d32";
    let escalaBosque = 1.05;

    if (Number.isFinite(humedad)) {
      if (humedad < 0.16) {
        colorFollaje = "#d97706";
        colorSuelo = "#452715";
        escalaBosque = 0.85;
      } else if (humedad < 0.24) {
        colorFollaje = "#84cc16";
        colorSuelo = "#1e3a29";
        escalaBosque = 0.95;
      }
    }

    capaSuelo.material.color.set(colorSuelo);
    arboles.forEach((arb, idx) => {
      arb.userData.matCopa.color.set(colorFollaje);
      if (arbolSeleccionado !== idx) {
        arb.userData.matCopa.emissiveIntensity = 0.45;
      }
      arb.scale.setScalar(
        (idx === 0 ? 1.05 : idx === 1 ? 0.9 : 1.15) * escalaBosque
      );
    });

    const faunaActiva = !estilo.tormenta && estado.viento < 32;
    luciernagas.visible = faunaActiva;
    aves.forEach((a) => {
      a.malla.visible = faunaActiva;
    });

    if (hayConsulta) {
      const vector = coordenadasAVector3(
        THREE,
        estado.lat,
        estado.lon,
        radioGlobo + 0.014
      );
      pinGrupo.position.copy(vector);
      pinGrupo.visible = true;
      rotacionObjetivo.x = (estado.lat * Math.PI) / 180;
      rotacionObjetivo.y = ((-estado.lon - 90) * Math.PI) / 180;
    }

    renderer.render(scene, camera);
  }

  function resizeScene() {
    const bounds = canvas.getBoundingClientRect();
    const width = Math.max(bounds.width, 1);
    const height = Math.max(bounds.height, 1);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    const aspecto = width / height;
    const mitadVista =
      camera.position.z * Math.tan((camera.fov * Math.PI) / 360) * aspecto;
    const esVistaEstrecha = aspecto < 0.8;
    globoGrupo.position.set(
      mitadVista * (esVistaEstrecha ? 0.18 : 0.25),
      0,
      -0.5
    );
    globoGrupo.scale.setScalar(esVistaEstrecha ? 0.6 : 1);

    const desplazamientoX = -mitadVista * (esVistaEstrecha ? 0.42 : 0.55);
    dioramaGrupo.position.set(
      desplazamientoX,
      esVistaEstrecha ? -0.2 : -0.65,
      0.55
    );
    dioramaGrupo.scale.setScalar(esVistaEstrecha ? 0.48 : 1);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  }

  function renderFrame(tiempo = 0) {
    animationId = 0;
    if (
      preferenciasMovimientoReducido.matches ||
      document.visibilityState === "hidden"
    ) {
      return;
    }

    if (!arrastrando) {
      rotacionObjetivo.y += 0.0012 * factorVelocidad;
    }

    rotacionActual.x += (rotacionObjetivo.x - rotacionActual.x) * 0.08;
    rotacionActual.y += (rotacionObjetivo.y - rotacionActual.y) * 0.08;
    globoGrupo.rotation.x = rotacionActual.x;
    globoGrupo.rotation.y = rotacionActual.y;

    if (dioramaGrupo.visible) {
      dioramaGrupo.rotation.y = rotacionActual.y * 0.35;
      luciernagas.rotation.y += 0.003;

      aves.forEach((ave, i) => {
        ave.angulo += 0.012 + i * 0.003;
        ave.malla.position.set(
          Math.cos(ave.angulo) * ave.radio,
          ave.altura + Math.sin(tiempo * 0.003 + i) * 0.04,
          Math.sin(ave.angulo) * ave.radio
        );
        ave.malla.rotation.y = -ave.angulo;
      });
    }

    sistemaViento.rotation.y -= 0.002 * factorVelocidad;
    camera.position.z += (zoomObjetivo - camera.position.z) * 0.1;
    renderer.render(scene, camera);
    animationId = window.requestAnimationFrame(renderFrame);
  }

  function iniciarAnimacion() {
    if (
      !preferenciasMovimientoReducido.matches &&
      document.visibilityState !== "hidden" &&
      !animationId
    ) {
      animationId = window.requestAnimationFrame(renderFrame);
    }
  }

  motorVisual = { actualizar };
  window.addEventListener("resize", resizeScene, { passive: true });
  const observadorTamaño = new ResizeObserver(resizeScene);
  observadorTamaño.observe(canvas.parentElement);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      window.cancelAnimationFrame(animationId);
      animationId = 0;
    } else {
      iniciarAnimacion();
    }
  });

  resizeScene();
  actualizar(estadoPendiente);
  iniciarAnimacion();
}
