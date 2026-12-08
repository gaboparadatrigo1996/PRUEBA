import Image from 'next/image';

import { combinarClases } from '@/librerias/clases';

interface PropiedadesLogoMarca {
  className?: string;
  prioritaria?: boolean;
  /** Usa la variante transparente en tonos claros para fondos oscuros sin caja de fondo */
  sobreFondoOscuro?: boolean;
}

/**
 * Logotipo institucional oficial de InmoAndes Bolivia (creado con IA generativa
 * y postprocesado en variantes transparentes para fondos claros y oscuros).
 */
export function LogoMarca({
  className,
  prioritaria = false,
  sobreFondoOscuro = false,
}: PropiedadesLogoMarca) {
  return (
    <Image
      src={sobreFondoOscuro ? '/logo-inmoandes-claro.png' : '/logo-inmoandes.png'}
      alt="InmoAndes"
      width={560}
      height={337}
      priority={prioritaria}
      className={combinarClases('h-10 w-auto object-contain select-none', className)}
    />
  );
}
