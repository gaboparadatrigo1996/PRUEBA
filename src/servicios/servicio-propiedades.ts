import { EstadoPropiedad, Prisma } from '@prisma/client';

import { ErrorNoAutorizado, ErrorNoEncontrado, ErrorValidacion } from '@/librerias/errores';
import { exigirPropiedadEditable, exigirTransicionValida } from '@/librerias/maquina-estados';
import { buscarCategoriaPorIdBd } from '@/repositorios/repositorio-categorias';
import {
  actualizarEstadoPropiedadBd,
  actualizarPropiedadBd,
  buscarPropiedadPorIdBd,
  buscarPropiedadPublicaPorIdBd,
  contarPropiedadesAgentePorEstadoBd,
  crearPropiedadBd,
  eliminarPropiedadBd,
  listarPropiedadesDeAgenteBd,
  listarPropiedadesPublicasBd,
  type PropiedadGestionBd,
  type PropiedadPublicaBd,
} from '@/repositorios/repositorio-propiedades';
import { eliminarImagenLocalSiAplica } from '@/servicios/servicio-almacenamiento';
import {
  calcularPrecioBolivianos,
  obtenerTipoCambioOficial,
  obtenerTipoCambioOficialOpcional,
  type ResultadoTipoCambioOficial,
} from '@/servicios/servicio-tipo-cambio';
import type {
  MetadatosPaginacion,
  PropiedadGestionDto,
  PropiedadPublicaDto,
  ResultadoPaginado,
} from '@/tipos/dominio';
import type {
  DatosActualizarPropiedad,
  DatosCrearPropiedad,
  FiltrosPropiedadesAgente,
  FiltrosPropiedadesPublicas,
} from '@/validaciones/propiedades';

function construirPaginacion(pagina: number, limite: number, total: number): MetadatosPaginacion {
  return {
    pagina,
    limite,
    total,
    totalPaginas: Math.max(1, Math.ceil(total / limite)),
  };
}

function resolverMontosEnBolivianos(
  registro: {
    precioUsd: Prisma.Decimal;
    tipoCambioAplicado: Prisma.Decimal;
    precioBob: Prisma.Decimal;
    fechaTipoCambio: Date;
  },
  tipoCambioVigente?: ResultadoTipoCambioOficial | null
): {
  tipoCambioAplicado: number;
  precioBob: number;
  fechaTipoCambio: string;
} {
  if (tipoCambioVigente) {
    const precioBobVigente = calcularPrecioBolivianos(
      registro.precioUsd,
      tipoCambioVigente.valorVenta
    );
    return {
      tipoCambioAplicado: Number(tipoCambioVigente.valorVenta.toFixed(4)),
      precioBob: Number(precioBobVigente.toFixed(2)),
      fechaTipoCambio: tipoCambioVigente.fechaReferencia.toISOString(),
    };
  }

  return {
    tipoCambioAplicado: Number(registro.tipoCambioAplicado.toFixed(4)),
    precioBob: Number(registro.precioBob.toFixed(2)),
    fechaTipoCambio: registro.fechaTipoCambio.toISOString(),
  };
}

export function mapearPropiedadPublica(
  registro: PropiedadPublicaBd,
  tipoCambioVigente?: ResultadoTipoCambioOficial | null
): PropiedadPublicaDto {
  const conversion = resolverMontosEnBolivianos(registro, tipoCambioVigente);
  return {
    id: registro.id,
    titulo: registro.titulo,
    imagenPrincipal: registro.imagenPrincipal,
    imagenesGaleria: registro.imagenes.map((img) => img.url),
    fechaPublicacion: (registro.fechaPublicacion ?? new Date()).toISOString(),
    ciudad: registro.ciudad,
    zona: registro.zona,
    descripcion: registro.descripcion,
    precioUsd: Number(registro.precioUsd.toFixed(2)),
    tipoCambioAplicado: conversion.tipoCambioAplicado,
    precioBob: conversion.precioBob,
    fechaTipoCambio: conversion.fechaTipoCambio,
    categoria: registro.categoria,
    agente: registro.agente,
  };
}

export function mapearPropiedadGestion(
  registro: PropiedadGestionBd,
  tipoCambioVigente?: ResultadoTipoCambioOficial | null
): PropiedadGestionDto {
  const conversion = resolverMontosEnBolivianos(registro, tipoCambioVigente);
  return {
    id: registro.id,
    titulo: registro.titulo,
    imagenPrincipal: registro.imagenPrincipal,
    imagenesGaleria: registro.imagenes.map((img) => img.url),
    fechaPublicacion: registro.fechaPublicacion ? registro.fechaPublicacion.toISOString() : null,
    ciudad: registro.ciudad,
    zona: registro.zona,
    descripcion: registro.descripcion,
    precioUsd: Number(registro.precioUsd.toFixed(2)),
    tipoCambioAplicado: conversion.tipoCambioAplicado,
    precioBob: conversion.precioBob,
    fechaTipoCambio: conversion.fechaTipoCambio,
    estado: registro.estado,
    creadoEn: registro.creadoEn.toISOString(),
    actualizadoEn: registro.actualizadoEn.toISOString(),
    categoria: registro.categoria,
    agente: registro.agente,
    revisiones: registro.revisiones.map((rev) => ({
      id: rev.id,
      decision: rev.decision,
      observaciones: rev.observaciones,
      creadoEn: rev.creadoEn.toISOString(),
      supervisor: rev.supervisor,
    })),
  };
}

async function exigirPropiedadPropiaDelAgente(
  propiedadId: string,
  agenteId: string
): Promise<PropiedadGestionBd> {
  const propiedad = await buscarPropiedadPorIdBd(propiedadId);
  if (!propiedad) {
    throw new ErrorNoEncontrado('La propiedad solicitada no existe.');
  }
  if (propiedad.agenteId !== agenteId) {
    throw new ErrorNoAutorizado('No tienes permisos para acceder o modificar esta propiedad.');
  }
  return propiedad;
}

async function exigirCategoriaExistente(categoriaId: string): Promise<void> {
  const categoria = await buscarCategoriaPorIdBd(categoriaId);
  if (!categoria) {
    throw new ErrorValidacion('La categoría seleccionada no existe.', {
      categoriaId: ['Selecciona una categoría válida del catálogo.'],
    });
  }
}

export async function obtenerPropiedadesPublicas(
  filtros: FiltrosPropiedadesPublicas
): Promise<ResultadoPaginado<PropiedadPublicaDto>> {
  const [{ registros, total }, tipoCambioVigente] = await Promise.all([
    listarPropiedadesPublicasBd(filtros),
    obtenerTipoCambioOficialOpcional(),
  ]);
  return {
    elementos: registros.map((registro) => mapearPropiedadPublica(registro, tipoCambioVigente)),
    paginacion: construirPaginacion(filtros.pagina, filtros.limite, total),
  };
}

export async function obtenerDetallePropiedadPublica(id: string): Promise<PropiedadPublicaDto> {
  const [propiedad, tipoCambioVigente] = await Promise.all([
    buscarPropiedadPublicaPorIdBd(id),
    obtenerTipoCambioOficialOpcional(),
  ]);
  if (!propiedad) {
    throw new ErrorNoEncontrado('La propiedad solicitada no está disponible.');
  }
  return mapearPropiedadPublica(propiedad, tipoCambioVigente);
}

export async function obtenerPropiedadesDelAgente(
  agenteId: string,
  filtros: FiltrosPropiedadesAgente
): Promise<ResultadoPaginado<PropiedadGestionDto>> {
  const [{ registros, total }, tipoCambioVigente] = await Promise.all([
    listarPropiedadesDeAgenteBd(agenteId, filtros),
    obtenerTipoCambioOficialOpcional(),
  ]);
  return {
    elementos: registros.map((registro) => mapearPropiedadGestion(registro, tipoCambioVigente)),
    paginacion: construirPaginacion(filtros.pagina, filtros.limite, total),
  };
}

export async function obtenerDetallePropiedadDelAgente(
  propiedadId: string,
  agenteId: string
): Promise<PropiedadGestionDto> {
  const [propiedad, tipoCambioVigente] = await Promise.all([
    exigirPropiedadPropiaDelAgente(propiedadId, agenteId),
    obtenerTipoCambioOficialOpcional(),
  ]);
  return mapearPropiedadGestion(propiedad, tipoCambioVigente);
}

export async function crearPropiedadDeAgente(
  agenteId: string,
  datos: DatosCrearPropiedad
): Promise<PropiedadGestionDto> {
  await exigirCategoriaExistente(datos.categoriaId);

  const tipoCambio = await obtenerTipoCambioOficial({ forzarConsulta: true });
  const precioUsdDecimal = new Prisma.Decimal(datos.precioUsd.toFixed(2));
  const precioBobDecimal = calcularPrecioBolivianos(precioUsdDecimal, tipoCambio.valorVenta);

  const galeriaLimpia = (datos.imagenesGaleria ?? []).filter(
    (url) => url !== datos.imagenPrincipal
  );

  const creada = await crearPropiedadBd({
    titulo: datos.titulo,
    imagenPrincipal: datos.imagenPrincipal,
    imagenesGaleria: galeriaLimpia,
    ciudad: datos.ciudad,
    zona: datos.zona,
    agenteId,
    descripcion: datos.descripcion,
    categoriaId: datos.categoriaId,
    precioUsd: precioUsdDecimal,
    tipoCambioAplicado: tipoCambio.valorVenta,
    precioBob: precioBobDecimal,
    fechaTipoCambio: tipoCambio.fechaReferencia,
  });

  return mapearPropiedadGestion(creada);
}

export async function actualizarPropiedadDeAgente(
  propiedadId: string,
  agenteId: string,
  datos: DatosActualizarPropiedad
): Promise<PropiedadGestionDto> {
  const propiedadActual = await exigirPropiedadPropiaDelAgente(propiedadId, agenteId);
  exigirPropiedadEditable(propiedadActual.estado, 'editar');
  await exigirCategoriaExistente(datos.categoriaId);

  const nuevoPrecioUsd = new Prisma.Decimal(datos.precioUsd.toFixed(2));
  const precioCambio = !nuevoPrecioUsd.equals(propiedadActual.precioUsd);

  let tipoCambioAplicado = propiedadActual.tipoCambioAplicado;
  let precioBob = propiedadActual.precioBob;
  let fechaTipoCambio = propiedadActual.fechaTipoCambio;

  // Al editar, actualiza siempre con el tipo de cambio oficial vigente (obligatorio si cambió el precio USD)
  const tipoCambioVigente = precioCambio
    ? await obtenerTipoCambioOficial({ forzarConsulta: true })
    : await obtenerTipoCambioOficialOpcional();

  if (tipoCambioVigente) {
    tipoCambioAplicado = tipoCambioVigente.valorVenta;
    precioBob = calcularPrecioBolivianos(nuevoPrecioUsd, tipoCambioAplicado);
    fechaTipoCambio = tipoCambioVigente.fechaReferencia;
  }

  const galeriaLimpia = (datos.imagenesGaleria ?? []).filter(
    (url) => url !== datos.imagenPrincipal
  );
  const imagenesAnteriores = [
    ...(propiedadActual.imagenPrincipal ? [propiedadActual.imagenPrincipal] : []),
    ...propiedadActual.imagenes.map((img) => img.url),
  ];
  const conjuntoNuevas = new Set<string>([
    ...(datos.imagenPrincipal ? [datos.imagenPrincipal] : []),
    ...galeriaLimpia,
  ]);

  const estabaAprobada = propiedadActual.estado === EstadoPropiedad.APROBADA;
  if (estabaAprobada) {
    exigirTransicionValida(propiedadActual.estado, EstadoPropiedad.BORRADOR);
  }

  const actualizada = await actualizarPropiedadBd(propiedadActual.id, {
    titulo: datos.titulo,
    imagenPrincipal: datos.imagenPrincipal,
    imagenesGaleria: galeriaLimpia,
    ciudad: datos.ciudad,
    zona: datos.zona,
    descripcion: datos.descripcion,
    categoriaId: datos.categoriaId,
    precioUsd: nuevoPrecioUsd,
    tipoCambioAplicado,
    precioBob,
    fechaTipoCambio,
    ...(estabaAprobada ? { estado: EstadoPropiedad.BORRADOR, fechaPublicacion: null } : {}),
  });

  for (const urlAnterior of imagenesAnteriores) {
    if (!conjuntoNuevas.has(urlAnterior)) {
      await eliminarImagenLocalSiAplica(urlAnterior);
    }
  }

  return mapearPropiedadGestion(actualizada);
}

async function limpiarImagenesPropiedad(propiedad: PropiedadGestionBd): Promise<void> {
  const todasLasImagenes = [
    ...(propiedad.imagenPrincipal ? [propiedad.imagenPrincipal] : []),
    ...propiedad.imagenes.map((img) => img.url),
  ];
  for (const url of todasLasImagenes) {
    await eliminarImagenLocalSiAplica(url);
  }
}

export async function eliminarPropiedadDeAgente(
  propiedadId: string,
  agenteId: string
): Promise<void> {
  const propiedadActual = await exigirPropiedadPropiaDelAgente(propiedadId, agenteId);
  exigirPropiedadEditable(propiedadActual.estado, 'eliminar');

  await eliminarPropiedadBd(propiedadActual.id);
  await limpiarImagenesPropiedad(propiedadActual);
}

/**
 * Permite al Supervisor eliminar cualquier propiedad independientemente de su estado
 * (incluyendo propiedades EN_REVISION o APROBADAS) y limpia sus fotografías asociadas.
 */
export async function eliminarPropiedadPorSupervisor(propiedadId: string): Promise<void> {
  const propiedadActual = await buscarPropiedadPorIdBd(propiedadId);
  if (!propiedadActual) {
    throw new ErrorNoEncontrado('La propiedad solicitada no existe.');
  }

  await eliminarPropiedadBd(propiedadActual.id);
  await limpiarImagenesPropiedad(propiedadActual);
}

export async function enviarPropiedadARevision(
  propiedadId: string,
  agenteId: string
): Promise<PropiedadGestionDto> {
  const propiedadActual = await exigirPropiedadPropiaDelAgente(propiedadId, agenteId);
  exigirTransicionValida(propiedadActual.estado, EstadoPropiedad.EN_REVISION);

  const actualizada = await actualizarEstadoPropiedadBd(
    propiedadActual.id,
    EstadoPropiedad.EN_REVISION
  );
  return mapearPropiedadGestion(actualizada);
}

export async function obtenerConteoPropiedadesAgente(agenteId: string): Promise<{
  total: number;
  BORRADOR: number;
  EN_REVISION: number;
  DEVUELTA: number;
  APROBADA: number;
}> {
  const filas = await contarPropiedadesAgentePorEstadoBd(agenteId);
  const conteo = {
    total: 0,
    BORRADOR: 0,
    EN_REVISION: 0,
    DEVUELTA: 0,
    APROBADA: 0,
  };

  for (const fila of filas) {
    conteo[fila.estado] = fila.cantidad;
    conteo.total += fila.cantidad;
  }

  return conteo;
}
