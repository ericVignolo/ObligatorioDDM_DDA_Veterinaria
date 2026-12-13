import type { Usuario } from '../types/Usuario';

// Personal de la semilla de la API. La contraseña solo se usa para los botones de «Cuentas de prueba» del ingreso,
// que aparecen únicamente en desarrollo (__DEV__) (C-034). El ingreso real lo valida la API.
export const CONTRASENA_DEMO = 'Vitalia2026!';

export const cuentasDemo: Usuario[] = [
  { id: 100, nombre: 'Ana Rodríguez', correo: 'ana.demo@vitalia.uy', rol: 'Cliente' },
  { id: 101, nombre: 'Pedro Gómez', correo: 'pedro.demo@vitalia.uy', rol: 'Cliente' },
  { id: 2, nombre: 'Dra. Lucía Ferreira', correo: 'ferreira@vitalia.uy', rol: 'Veterinario', profesionalId: 1 },
  { id: 3, nombre: 'Dr. Martín Silveira', correo: 'silveira@vitalia.uy', rol: 'Veterinario', profesionalId: 2 },
  { id: 4, nombre: 'Dra. Valentina Acosta', correo: 'acosta@vitalia.uy', rol: 'Veterinario', profesionalId: 3 },
  { id: 1, nombre: 'Laura Benítez', correo: 'recepcion@vitalia.uy', rol: 'Recepcionista' },
  { id: 5, nombre: 'Gonzalo Rivas', correo: 'admin@vitalia.uy', rol: 'Administrador' },
];
