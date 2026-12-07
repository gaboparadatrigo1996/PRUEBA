import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { GestorCategoriasSupervisor } from '@/componentes/panel/gestor-categorias-supervisor';
import { obtenerSesion } from '@/librerias/sesion';
import { obtenerCategoriasConConteo } from '@/servicios/servicio-categorias';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Gestión de categorías',
  description: 'Administración del catálogo de categorías inmobiliarias por supervisión.',
};

export default async function PaginaCategoriasSupervisor() {
  const sesion = await obtenerSesion();
  if (!sesion) {
    redirect('/ingresar?siguiente=/panel/supervisor/categorias');
  }
  if (sesion.rol !== 'SUPERVISOR') {
    redirect('/acceso-denegado');
  }

  const categorias = await obtenerCategoriasConConteo();

  return (
    <main id="contenido-principal" tabIndex={-1} className="focus:outline-none">
      <GestorCategoriasSupervisor categoriasIniciales={categorias} />
    </main>
  );
}
