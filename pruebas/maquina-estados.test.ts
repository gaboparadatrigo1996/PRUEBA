import { describe, expect, it } from 'vitest';

import { ErrorConflictoEstado } from '@/librerias/errores';
import {
  exigirPropiedadEditable,
  exigirTransicionValida,
  puedeEditarOEliminarPropiedad,
  puedeTransicionarEstado,
} from '@/librerias/maquina-estados';
import type { EstadoPropiedad } from '@/tipos/dominio';

describe('Máquina de estados de propiedades', () => {
  const transicionesValidas: Array<[EstadoPropiedad, EstadoPropiedad]> = [
    ['BORRADOR', 'EN_REVISION'],
    ['EN_REVISION', 'APROBADA'],
    ['EN_REVISION', 'DEVUELTA'],
    ['DEVUELTA', 'EN_REVISION'],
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

  it('permite editar y eliminar únicamente en BORRADOR o DEVUELTA', () => {
    expect(puedeEditarOEliminarPropiedad('BORRADOR')).toBe(true);
    expect(puedeEditarOEliminarPropiedad('DEVUELTA')).toBe(true);
    expect(() => exigirPropiedadEditable('BORRADOR', 'editar')).not.toThrow();
    expect(() => exigirPropiedadEditable('DEVUELTA', 'eliminar')).not.toThrow();

    expect(puedeEditarOEliminarPropiedad('EN_REVISION')).toBe(false);
    expect(puedeEditarOEliminarPropiedad('APROBADA')).toBe(false);
    expect(() => exigirPropiedadEditable('EN_REVISION', 'editar')).toThrow(ErrorConflictoEstado);
    expect(() => exigirPropiedadEditable('APROBADA', 'eliminar')).toThrow(ErrorConflictoEstado);
  });
});
