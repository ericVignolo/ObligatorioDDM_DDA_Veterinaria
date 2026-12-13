import { useEffect, useState } from 'react';
import { cargarClinica } from '../services/clinicaService';
import { cargarCatalogo } from '../services/prestacionService';
import { cargarProfesionales } from '../services/profesionalService';

// Catálogo público (servicios, profesionales y clínica) leído de la API una vez por apertura de la app (C-033).
// Lo comparten todas las pantallas: la primera que lo pide lo carga y las demás esperan esa misma carga.
type Estado = { listo: boolean; error: string | null };

let estado: Estado = { listo: false, error: null };
let enCurso: Promise<void> | null = null;
const avisos = new Set<(e: Estado) => void>();

function cambiar(nuevo: Estado) {
  estado = nuevo;
  avisos.forEach((f) => f(estado));
}

export function cargarCatalogoCompleto(forzar = false): Promise<void> {
  if (estado.listo && !forzar) return Promise.resolve();
  enCurso ??= (async () => {
    cambiar({ listo: estado.listo, error: null });
    // La clínica tiene datos de respaldo: si falla, no frena el resto.
    void cargarClinica();
    const [e1, e2] = await Promise.all([cargarCatalogo(), cargarProfesionales()]);
    const error = e1 ?? e2;
    cambiar({ listo: error === null, error });
    enCurso = null;
  })();
  return enCurso;
}

export function useCatalogo() {
  const [actual, setActual] = useState(estado);

  useEffect(() => {
    avisos.add(setActual);
    setActual(estado);
    void cargarCatalogoCompleto();
    return () => {
      avisos.delete(setActual);
    };
  }, []);

  return { ...actual, recargar: () => void cargarCatalogoCompleto(true) };
}
