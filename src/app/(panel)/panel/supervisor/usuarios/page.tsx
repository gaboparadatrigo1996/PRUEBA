import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { GestorUsuariosSupervisor } from '@/componentes/panel/gestor-usuarios-supervisor';
import { obtenerSesion } from '@/librerias/sesion';
import { obtenerUsuariosGestion } from '@/servicios/servicio-usuarios';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Gestión de equipo y agentes',
  description: 'Alta y administración interna de agentes inmobiliarios y supervisores.',
};

export default async function PaginaUsuariosSupervisor() {
  const sesion = await obtenerSesion();
  if (!sesion) {
    redirect('/ingresar?siguiente=/panel/supervisor/usuarios');
  }
  if (sesion.rol !== 'SUPERVISOR') {
    redirect('/acceso-denegado');
  }

  const usuarios = await obtenerUsuariosGestion();

  return (
    <main id="contenido-principal" tabIndex={-1} className="focus:outline-none">
      <GestorUsuariosSupervisor usuariosIniciales={usuarios} supervisorActualId={sesion.id} />
    </main>
  );
}
