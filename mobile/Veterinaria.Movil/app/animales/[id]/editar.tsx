import { useLocalSearchParams, useRouter } from 'expo-router';
import { FormularioAnimal } from '../../../components/FormularioAnimal';
import { Pantalla } from '../../../components/Pantalla';
import { Titulo } from '../../../components/Textos';
import { Vacio } from '../../../components/Vacio';
import { useAviso } from '../../../context/AvisoContext';
import { useSesion } from '../../../context/SesionContext';
import { EstadoCarga } from '../../../components/EstadoCarga';
import { useCarga } from '../../../hooks/useCarga';
import { cargarAnimal, cargarEspecies, editar, obtenerPorId, paraEditar } from '../../../services/animalService';

// Edición de la ficha (B-007, CU-CLI-01). Solo el responsable puede editarla (RN-18).
export default function EditarAnimal() {
  const router = useRouter();
  const avisar = useAviso();
  const { usuario } = useSesion();
  const { id } = useLocalSearchParams<{ id: string }>();
  const cuentaId = usuario?.rol === 'Cliente' ? usuario.id : null;
  const carga = useCarga(async () => (cuentaId === null ? null : (await cargarEspecies()) ?? (await cargarAnimal(Number(id), cuentaId))), [id, cuentaId]);
  const animal = cuentaId !== null ? obtenerPorId(Number(id), cuentaId) : undefined;

  if (cuentaId !== null && !carga.listo) return <EstadoCarga error={carga.error} reintentar={carga.recargar} />;

  if (!usuario || !animal) {
    return (
      <Pantalla>
        <Vacio icono="paw-outline" titulo="Animal no disponible" texto="No encontramos ese animal entre los tuyos." accion={{ texto: 'Ir a mis animales', onPress: () => router.navigate('/animales') }} />
      </Pantalla>
    );
  }

  return (
    <Pantalla>
      <Titulo>Editar a {animal.nombre}</Titulo>
      <FormularioAnimal
        inicial={paraEditar(animal)}
        textoBoton="Guardar cambios"
        onGuardar={async (datos) => {
          const r = await editar(animal.id, datos, usuario.id);
          if (r.exito) {
            avisar(r.mensaje, 'exito');
            router.back();
          }
          return r;
        }}
      />
    </Pantalla>
  );
}
