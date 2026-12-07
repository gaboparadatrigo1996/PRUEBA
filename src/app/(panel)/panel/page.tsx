import { redirect } from 'next/navigation';

import { obtenerRutaPanelPorRol, obtenerSesion } from '@/librerias/sesion';

export default async function PaginaPanelRaiz() {
  const sesion = await obtenerSesion();
  if (!sesion) {
    redirect('/ingresar');
  }
  redirect(obtenerRutaPanelPorRol(sesion.rol));
}
