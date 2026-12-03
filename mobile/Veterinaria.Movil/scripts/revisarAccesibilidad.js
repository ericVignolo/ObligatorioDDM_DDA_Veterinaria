// Revisión estática de B-018 (ESPECIFICACION_ACCESIBILIDAD.md, sección «Aplicación móvil»), solo con Node.
// Uso: npm run revisar  (desde mobile/Veterinaria.Movil). Sale con código 1 si encuentra algo.
// AM-01: todo <Pressable> tiene accessibilityRole y un nombre (accessibilityLabel o texto propio), salvo accessible={false}.
// AM-03: toda <Image> declara accessibilityLabel o se marca decorativa.
// PM-04: no hay console.log/warn/error/info en el código de la app.
const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const carpetas = ['app', 'components', 'context', 'services', 'hooks', 'utils'];
const archivos = [];
const recorrer = (dir) => {
  for (const nombre of fs.readdirSync(dir)) {
    const ruta = path.join(dir, nombre);
    if (fs.statSync(ruta).isDirectory()) recorrer(ruta);
    else if (/\.(tsx?|jsx?)$/.test(nombre)) archivos.push(ruta);
  }
};
carpetas.filter((c) => fs.existsSync(path.join(raiz, c))).forEach((c) => recorrer(path.join(raiz, c)));

// Devuelve el texto de la etiqueta de apertura que empieza en «desde», teniendo en cuenta llaves anidadas.
function etiquetaDeApertura(texto, desde) {
  let llaves = 0;
  for (let i = desde; i < texto.length; i++) {
    const c = texto[i];
    if (c === '{') llaves++;
    else if (c === '}') llaves--;
    else if (c === '>' && llaves === 0 && texto[i - 1] !== '=') return texto.slice(desde, i + 1);
  }
  return texto.slice(desde);
}

const linea = (texto, indice) => texto.slice(0, indice).split('\n').length;
const hallazgos = [];

for (const archivo of archivos) {
  const texto = fs.readFileSync(archivo, 'utf8');
  const rel = path.relative(raiz, archivo).split(path.sep).join('/');

  for (const m of texto.matchAll(/<Pressable\b/g)) {
    const etiqueta = etiquetaDeApertura(texto, m.index);
    if (/accessible=\{false\}/.test(etiqueta)) continue;
    if (!/accessibilityRole=/.test(etiqueta)) hallazgos.push(`${rel}:${linea(texto, m.index)} AM-01 Pressable sin accessibilityRole`);
    // El nombre puede salir del texto hijo; solo se exige etiqueta si el hijo directo no tiene <Text>.
    const cierre = texto.indexOf('</Pressable>', m.index);
    const cuerpo = cierre > 0 ? texto.slice(m.index, cierre) : etiqueta;
    if (!/accessibilityLabel=/.test(etiqueta) && !/<(Text|Parrafo|Nota|Subtitulo)\b/.test(cuerpo))
      hallazgos.push(`${rel}:${linea(texto, m.index)} AM-01 Pressable sin nombre (ni accessibilityLabel ni texto)`);
  }

  for (const m of texto.matchAll(/<Image\b/g)) {
    const etiqueta = etiquetaDeApertura(texto, m.index);
    if (!/accessibilityLabel=|accessibilityElementsHidden/.test(etiqueta)) hallazgos.push(`${rel}:${linea(texto, m.index)} AM-03 Image sin descripción ni marca de decorativa`);
  }

  for (const m of texto.matchAll(/console\.(log|warn|error|info|debug)\(/g)) {
    hallazgos.push(`${rel}:${linea(texto, m.index)} PM-04 console.${m[1]} en el código de la app`);
  }
}

if (hallazgos.length === 0) {
  console.log(`Revisión de accesibilidad y privacidad: ${archivos.length} archivos, sin hallazgos.`);
} else {
  console.log(hallazgos.join('\n'));
  console.log(`${hallazgos.length} hallazgos en ${archivos.length} archivos.`);
  process.exit(1);
}
