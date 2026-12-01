# Aplicación del clima

Aplicación web en JavaScript vanilla para explorar el clima, la humedad del suelo y los registros de plantas alrededor de ciudades y ecosistemas bajo presión. No requiere dependencias de proyecto ni claves de API.

## Estructura

```text
WeatherApp--IA/
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── app.js
│   ├── api/
│   │   ├── gbifApi.js
│   │   ├── httpClient.js
│   │   └── openMeteoApi.js
│   ├── config/
│   │   ├── criticalZones.js
│   │   └── weatherDescriptions.js
│   ├── domain/
│   │   └── plantingAdvisor.js
│   ├── scene/
│   │   └── weatherScene.js
│   ├── ui/
│   │   └── weatherView.js
│   └── validators/
│       └── locationValidators.js
└── README.md
```

`index.html` define la interfaz semántica y `css/styles.css` concentra sus estilos. `js/app.js` coordina los módulos:

- `api/`: cliente HTTP compartido e integraciones de Open-Meteo y GBIF.
- `config/`: catálogo de zonas de referencia y descripciones de códigos meteorológicos.
- `domain/`: diagnóstico orientativo de condiciones para plantar.
- `validators/`: validación de búsquedas y zonas seleccionadas.
- `ui/`: estados accesibles y renderizado seguro del clima, suelo y especies.
- `scene/`: escena Three.js, partículas, adaptación de ventana y movimiento reducido.

## Ejecutar

Sirve la carpeta mediante Live Server de VS Code (los módulos ES no funcionan al abrir el archivo directamente). Busca una ciudad o elige una de las zonas críticas para ver clima, suelo y registros de plantas. Se necesita conexión a internet para Open-Meteo, GBIF y Three.js desde jsDelivr. Si WebGL no está disponible, las consultas de datos siguen funcionando sin la escena animada.

## Pruebas

Ejecuta `npm test` con Node.js para correr las pruebas unitarias del diagnóstico del suelo y del renderizado de resultados.

## Enfoque elegido

Open-Meteo aporta clima actual, humedad y temperatura del suelo, además de precipitación horaria para las últimas 24 horas. El diagnóstico de plantación es orientativo: no sustituye la selección de especies nativas ni la evaluación de campo. GBIF aporta hasta tres especies únicas dentro de una caja geográfica de ±0,35° por coordenada; la distancia este-oeste disminuye en latitudes altas, por lo que no es un radio circular uniforme ni un inventario exhaustivo. Las zonas y sus etiquetas son referencias editoriales, no límites ni evaluaciones oficiales de conservación.

Three.js dibuja una escena ambiental adaptada al código meteorológico y a la preferencia del sistema por reducir movimiento. Open-Meteo, GBIF y jsDelivr se consultan sin claves para este uso.
