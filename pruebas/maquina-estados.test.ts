import { describe, expect, it } from 'vitest';

import { ErrorConflictoEstado } from '@/librerias/errores';
import {
  exigirPropiedadEditable,
  exigirTransicionValida,
  puedeEditarPropiedadAgente,
  puedeEliminarPropiedadAgente,
  puedeTransicionarEstado,
} from '@/librerias/maquina-estados';
import type { EstadoPropiedad } from '@/tipos/dominio';

describe('Máquina de estados de propiedades', () => {
  const transicionesValidas: Array<[EstadoPropiedad, EstadoPropiedad]> = [
    ['BORRADOR', 'EN_REVISION'],
    ['EN_REVISION', 'APROBADA'],
    ['EN_REVISION', 'DEVUELTA'],
    ['DEVUELTA', 'EN_REVISION'],
    ['APROBADA', 'BORRADOR'],
  ];

  const todosLosEstados: EstadoPropiedad[] = ['BORRADOR', 'EN_REVISION', 'DEVUELTA', 'APROBADA'];

  it.each(transicionesValidas)('permite la transición válida %s -> %s', (actual, destino) => {
    expect(puedeTransicionarEstado(actual, destino)).toBe(true);
    expect(() => exigirTransicionValida(actual, destino)).not.toThrow();
  });

  it('rechaza todas las demás combinaciones con ErrorConflictoEstado (409)', () => {
    for (const actual of todosLosEstados) {
      for (const destino of todosLosEstados) {
        const esValida = transicionesValidas.some(([a, d]) => a === actual && d === destino);
        if (esValida) {
          continue;
        }

        expect(puedeTransicionarEstado(actual, destino)).toBe(false);
        expect(() => exigirTransicionValida(actual, destino)).toThrow(ErrorConflictoEstado);
      }
    }
  });

  it('permite al agente editar en BORRADOR, DEVUELTA o APROBADA y bloquea en EN_REVISION', () => {
    expect(puedeEditarPropiedadAgente('BORRADOR')).toBe(true);
    expect(puedeEditarPropiedadAgente('DEVUELTA')).toBe(true);
    expect(puedeEditarPropiedadAgente('APROBADA')).toBe(true);
    expect(puedeEditarPropiedadAgente('EN_REVISION')).toBe(false);

    expect(() => exigirPropiedadEditable('BORRADOR', 'editar')).not.toThrow();
    expect(() => exigirPropiedadEditable('DEVUELTA', 'editar')).not.toThrow();
    expect(() => exigirPropiedadEditable('APROBADA', 'editar')).not.toThrow();
    expect(() => exigirPropiedadEditable('EN_REVISION', 'editar')).toThrow(ErrorConflictoEstado);
  });

  it('permite al agente eliminar únicamente en BORRADOR o DEVUELTA', () => {
    expect(puedeEliminarPropiedadAgente('BORRADOR')).toBe(true);
    expect(puedeEliminarPropiedadAgente('DEVUELTA')).toBe(true);
    expect(puedeEliminarPropiedadAgente('EN_REVISION')).toBe(false);
    expect(puedeEliminarPropiedadAgente('APROBADA')).toBe(false);

    expect(() => exigirPropiedadEditable('BORRADOR', 'eliminar')).not.toThrow();
    expect(() => exigirPropiedadEditable('DEVUELTA', 'eliminar')).not.toThrow();
    expect(() => exigirPropiedadEditable('EN_REVISION', 'eliminar')).toThrow(ErrorConflictoEstado);
    expect(() => exigirPropiedadEditable('APROBADA', 'eliminar')).toThrow(ErrorConflictoEstado);
  });
});
