// Dirección de la API (C-033). Se configura en el archivo .env de esta carpeta con EXPO_PUBLIC_API_URL
// (ver .env.example). Desde el celular no sirve «localhost»: va la IP de la PC en la red local y el perfil
// «movil» de la API, que escucha en http://0.0.0.0:5191 además de https://localhost:7191. En el emulador de Android: http://10.0.2.2:5191.
export const API_URL = `${(process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:5191').trim().replace(/\/+$/, '')}/`;
