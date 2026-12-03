import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { puedeReiniciar, reiniciarDemostracion } from '../services/demoService';
import { Boton } from './Boton';
import { Icono } from './Icono';
import { Nota, Parrafo, Titulo } from './Textos';

// B-019 (alternativa visual ante errores; RNF-USA-02): si una pantalla falla, se ve esto en vez de una pantalla en blanco.
// No muestra el detalle técnico del error (puede traer datos; PM-04) y no depende de la sesión ni de los avisos,
// porque se dibuja fuera de sus proveedores.
export function ErrorPantalla({ reintentar }: { reintentar: () => void }) {
  return (
    <SafeAreaView className="flex-1 bg-fondo dark:bg-fondo-oscuro">
      <View accessibilityRole="alert" className="flex-1 items-center justify-center gap-4 p-6">
        <Icono nombre="alert-circle-outline" color="peligro" tamano={48} />
        <Titulo>Algo no salió bien</Titulo>
        <Parrafo>Esta pantalla no se pudo mostrar. Lo que ya guardaste no se pierde por esto.</Parrafo>
        <Nota>Probá de nuevo. Si vuelve a pasar, reiniciá la app (en la demostración, eso vuelve los datos al inicio). Si es una urgencia, llamá a la guardia de la clínica.</Nota>
        <View className="w-full max-w-sm gap-2">
          <Boton texto="Reintentar" icono="refresh-outline" onPress={reintentar} />
          {puedeReiniciar() ? <Boton texto="Reiniciar la app" icono="reload-outline" variante="secundario" onPress={reiniciarDemostracion} /> : null}
        </View>
      </View>
    </SafeAreaView>
  );
}
