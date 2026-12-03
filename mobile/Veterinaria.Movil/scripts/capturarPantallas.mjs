// Capturas de diseño de la app móvil (B-002, DT-DIS-02). Recorre las pantallas principales del Visitante, del Cliente
// y del Veterinario en tema claro y oscuro, y guarda PNG de 390 × 844 (escala 2) en design/vitalia/capturas/movil/.
// Usa Chrome sin ventana por el protocolo de depuración (sin dependencias). Requiere la app web corriendo:
//   npx expo start --web --port 8099      (en otra terminal)
//   node scripts/capturarPantallas.mjs    (desde mobile/Veterinaria.Movil)
// Variables opcionales: CHROME (ruta del navegador), URL_APP (por defecto http://localhost:8099).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const SALIDA = path.resolve(aqui, '../../../design/vitalia/capturas/movil');
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const URL_APP = process.env.URL_APP ?? 'http://localhost:8099';
const PUERTO = 9333;
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'vitalia-capturas-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`, '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });

let ws;
let siguiente = 0;
const pendientes = new Map();
function enviar(method, params = {}) {
  const id = ++siguiente;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pendientes.set(id, { resolve, reject }));
}
async function evaluar(expr) {
  const r = await enviar('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
  return r.result.value;
}

async function conectar() {
  for (let i = 0; i < 40; i++) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json();
      const pagina = lista.find((p) => p.type === 'page');
      if (pagina) {
        ws = new WebSocket(pagina.webSocketDebuggerUrl);
        await new Promise((r, e) => { ws.onopen = r; ws.onerror = e; });
        ws.onmessage = (m) => {
          const d = JSON.parse(m.data);
          if (d.id && pendientes.has(d.id)) {
            const p = pendientes.get(d.id);
            pendientes.delete(d.id);
            d.error ? p.reject(new Error(d.error.message)) : p.resolve(d.result);
          }
        };
        return;
      }
    } catch { /* Chrome todavía arranca */ }
    await esperar(250);
  }
  throw new Error('No se pudo conectar con Chrome.');
}

// Toca el primer control visible cuyo texto o etiqueta coincide (primero exacto, después «empieza con»).
let tocoAlgo = false;
async function tocar(texto, roles = 'button,link,radio') {
  tocoAlgo = true;
  const ok = await evaluar(`(() => {
    const roles = ${JSON.stringify(roles)}.split(',').map(r => '[role="' + r + '"]').join(',');
    const norm = (s) => (s || '').replace(/\\s+/g, ' ').trim();
    const visibles = [...document.querySelectorAll(roles)].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
    const t = ${JSON.stringify(texto)};
    const el = visibles.find(e => norm(e.innerText) === t || norm(e.getAttribute('aria-label')) === t)
      || visibles.find(e => norm(e.innerText).startsWith(t) || norm(e.getAttribute('aria-label')).startsWith(t))
      || visibles.find(e => norm(e.innerText).endsWith(t))
      || visibles.find(e => norm(e.innerText).includes(t) || norm(e.getAttribute('aria-label')).includes(t));
    if (!el) return false;
    el.click();
    return true;
  })()`);
  if (!ok) throw new Error(`no encontré «${texto}»`);
  await esperar(1200);
}
const pestana = (texto) => tocar(texto, 'tab');
const volver = async () => { await evaluar('history.back()'); await esperar(1200); };
async function ir(ruta) {
  await enviar('Page.navigate', { url: URL_APP + ruta });
  await esperar(3500);
}

let tema = 'claro';
let numero = 0;
const resultado = { ok: [], omitidas: [] };
async function capturar(nombre) {
  numero++;
  const archivo = path.join(SALIDA, tema, `${String(numero).padStart(2, '0')}-${nombre}.png`);
  const { data } = await enviar('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(archivo, Buffer.from(data, 'base64'));
  resultado.ok.push(`${tema}/${path.basename(archivo)}`);
}
// Un paso que falla se anota y no corta el recorrido.
async function paso(nombre, acciones) {
  tocoAlgo = false;
  try {
    await acciones();
    // El aviso flotante de una acción dura 4 segundos: se espera a que se vaya para que no tape la pantalla.
    if (tocoAlgo) await esperar(4300);
    await capturar(nombre);
  } catch (e) {
    numero++;
    resultado.omitidas.push(`${tema}/${nombre}: ${e.message}`);
  }
}

async function recorrido() {
  // Visitante
  await paso('visitante-inicio', () => ir('/'));
  await paso('visitante-servicios', () => ir('/servicios'));
  await paso('visitante-servicio', () => ir('/servicios/1'));
  await paso('visitante-urgencias', () => ir('/urgencias'));
  await paso('visitante-ingresar', () => ir('/ingresar'));

  // Cliente (Ana)
  await paso('cliente-inicio', async () => { await tocar('Ana Rodríguez · Cliente'); await tocar('Ingresar'); await pestana('Inicio'); });
  await paso('cliente-animales', () => pestana('Animales'));
  await paso('cliente-ficha-animal', () => tocar('Toby'));
  await paso('cliente-turnos', async () => { await volver(); await pestana('Turnos'); });
  await paso('cliente-reserva', async () => { await pestana('Inicio'); await tocar('Reservar turno'); });
  await paso('cliente-avisos', async () => { await volver(); await pestana('Avisos'); });
  await paso('cliente-perfil', () => pestana('Perfil'));
  await paso('cliente-preferencias', () => tocar('Preferencias y privacidad'));
  await paso('cliente-asistencia', async () => { await volver(); await pestana('Inicio'); await tocar('Pedir asistencia'); });

  // Veterinario (Dra. Ferreira)
  await paso('veterinario-agenda', async () => {
    await ir('/ingresar');
    await tocar('Dra. Lucía Ferreira · Veterinario'); await tocar('Ingresar'); await pestana('Agenda');
  });
  await paso('veterinario-turno', () => tocar('Toby'));
  await paso('veterinario-consulta', async () => { await tocar('Marcar la llegada'); await tocar('Iniciar atención'); });
  await paso('veterinario-asistencias', async () => { await volver(); await volver(); await pestana('Asistencias'); });
  await paso('veterinario-avisos', () => pestana('Avisos'));
  await paso('veterinario-perfil', () => pestana('Perfil'));
}

try {
  await conectar();
  await enviar('Page.enable');
  await enviar('Runtime.enable');
  await enviar('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  for (const t of ['claro', 'oscuro']) {
    tema = t;
    numero = 0;
    fs.mkdirSync(path.join(SALIDA, t), { recursive: true });
    await enviar('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: t === 'claro' ? 'light' : 'dark' }] });
    await ir('/');
    await evaluar('localStorage.clear(); sessionStorage.clear(); true');
    await recorrido();
  }
} finally {
  console.log(`Capturas guardadas: ${resultado.ok.length} en ${SALIDA}`);
  if (resultado.omitidas.length) console.log('Omitidas:\n  ' + resultado.omitidas.join('\n  '));
  ws?.close();
  chrome.kill();
}
