import type { ReactNode } from 'react';
import { View } from 'react-native';

// Acciones de una tarjeta en fila, alineadas a la derecha (diseño E, 2026-12-03).
// Orden: primero la terciaria y al final la principal, que queda junto al borde derecho.
// Si no entran en el ancho, pasan a la línea siguiente.
export function FilaAcciones({ children }: { children: ReactNode }) {
  return <View className="mt-1 flex-row flex-wrap items-center justify-end gap-2">{children}</View>;
}
