import type { ReactNode } from 'react';

import { CabeceraPublica } from '@/componentes/compartidos/cabecera-publica';
import { PiePagina } from '@/componentes/compartidos/pie-pagina';
import { obtenerSesion } from '@/librerias/sesion';
import { obtenerTipoCambioOficial } from '@/servicios/servicio-tipo-cambio';

interface PropiedadesLayoutPublico {
  children: ReactNode;
}

export default async function LayoutPublico({ children }: PropiedadesLayoutPublico) {
  const [sesion, tipoCambioVigente] = await Promise.all([
    obtenerSesion().catch(() => null),
    obtenerTipoCambioOficial()
      .then((res) => Number(res.valorVenta.toFixed(4)))
      .catch(() => null),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#f8f6f1]">
      <CabeceraPublica sesion={sesion} tipoCambioVigente={tipoCambioVigente} />
      <div className="flex-1">{children}</div>
      <PiePagina />
    </div>
  );
}
