import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

// Escala tipográfica (S2) con Nunito. Siempre con sus colores de modo claro y oscuro.
export function Titulo({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" className="font-nunito-negrita text-2xl text-texto dark:text-texto-oscuro">
      {children}
    </Text>
  );
}

// Título de sección con punto de color según el tipo (diseño E, 2026-12-03). Sin `punto` queda como antes.
export type PuntoSeccion = 'primario' | 'aviso' | 'suave' | 'info' | 'acento';
const puntos: Record<PuntoSeccion, string> = {
  primario: 'bg-primario dark:bg-primario-oscuro',
  aviso: 'bg-aviso dark:bg-aviso-oscuro',
  suave: 'bg-texto-suave dark:bg-texto-suave-oscuro',
  info: 'bg-info dark:bg-info-oscuro',
  acento: 'bg-acento dark:bg-acento-oscuro',
};

export function Subtitulo({ children, punto }: { children: ReactNode; punto?: PuntoSeccion }) {
  const texto = (
    <Text accessibilityRole="header" className="font-nunito-negrita text-lg text-texto dark:text-texto-oscuro">
      {children}
    </Text>
  );
  if (!punto) return texto;
  return (
    <View className="-mb-2 mt-4 flex-row items-center gap-2">
      <View className={`h-2 w-2 rounded-full ${puntos[punto]}`} />
      {texto}
    </View>
  );
}

export function Parrafo({ children, suave }: { children: ReactNode; suave?: boolean }) {
  return (
    <Text
      className={`font-nunito text-base ${suave ? 'text-texto-suave dark:text-texto-suave-oscuro' : 'text-texto dark:text-texto-oscuro'}`}
    >
      {children}
    </Text>
  );
}

export function Nota({ children }: { children: ReactNode }) {
  return <Text className="font-nunito text-sm text-texto-suave dark:text-texto-suave-oscuro">{children}</Text>;
}
