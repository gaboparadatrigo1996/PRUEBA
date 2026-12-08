'use client';

import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FileJson,
  Loader2,
  Lock,
  Play,
  Search,
  Terminal,
  Unlock,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { combinarClases } from '@/librerias/clases';

type MetodoHttp = 'get' | 'post' | 'put' | 'patch' | 'delete';

interface EsquemaOpenApi {
  $ref?: string;
  type?: string;
  format?: string;
  example?: unknown;
  default?: unknown;
  enum?: string[];
  required?: string[];
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  items?: EsquemaOpenApi;
  properties?: Record<string, EsquemaOpenApi>;
}

interface ParametroOpenApi {
  name: string;
  in: 'path' | 'query';
  required?: boolean;
  description?: string;
  schema?: EsquemaOpenApi;
}

interface OperacionOpenApi {
  tags?: string[];
  summary?: string;
  description?: string;
  security?: Array<Record<string, string[]>>;
  parameters?: ParametroOpenApi[];
  requestBody?: {
    required?: boolean;
    content?: Record<string, { schema?: EsquemaOpenApi }>;
  };
  responses?: Record<string, { description?: string }>;
}

interface DocumentoOpenApi {
  openapi: string;
  info: {
    title: string;
    version: string;
    description?: string;
  };
  tags?: Array<{ name: string; description?: string }>;
  components?: {
    schemas?: Record<string, EsquemaOpenApi>;
  };
  paths: Record<string, Partial<Record<MetodoHttp, OperacionOpenApi>>>;
}

interface EndpointAplanado {
  clave: string;
  metodo: MetodoHttp;
  ruta: string;
  etiqueta: string;
  operacion: OperacionOpenApi;
}

interface ResultadoPrueba {
  estado: number;
  textoEstado: string;
  duracionMs: number;
  cuerpo: string;
  esJson: boolean;
  urlEjecutada: string;
}

const ESTILOS_METODO: Record<MetodoHttp, { insignia: string; borde: string; fondoSuave: string }> =
  {
    get: {
      insignia: 'bg-[#1d4ed8] text-white',
      borde: 'border-[#bfdbfe]',
      fondoSuave: 'bg-[#eff6ff]/65',
    },
    post: {
      insignia: 'bg-[#166534] text-white',
      borde: 'border-[#bbf7d0]',
      fondoSuave: 'bg-[#f0fdf4]/65',
    },
    put: {
      insignia: 'bg-[#b45309] text-white',
      borde: 'border-[#fde68a]',
      fondoSuave: 'bg-[#fffbeb]/65',
    },
    patch: {
      insignia: 'bg-[#0f766e] text-white',
      borde: 'border-[#99f6e4]',
      fondoSuave: 'bg-[#f0fdfa]/65',
    },
    delete: {
      insignia: 'bg-[#b91c1c] text-white',
      borde: 'border-[#fecaca]',
      fondoSuave: 'bg-[#fef2f2]/65',
    },
  };

function resolverEsquema(
  esquema: EsquemaOpenApi | undefined,
  esquemas: Record<string, EsquemaOpenApi>
): EsquemaOpenApi | undefined {
  if (!esquema) {
    return undefined;
  }
  if (esquema.$ref) {
    const nombre = esquema.$ref.replace('#/components/schemas/', '');
    return esquemas[nombre];
  }
  return esquema;
}

function construirEjemploDesdeEsquema(
  esquemaCrudo: EsquemaOpenApi | undefined,
  esquemas: Record<string, EsquemaOpenApi>
): unknown {
  const esquema = resolverEsquema(esquemaCrudo, esquemas);
  if (!esquema) {
    return {};
  }
  if (esquema.example !== undefined) {
    return esquema.example;
  }
  if (esquema.default !== undefined) {
    return esquema.default;
  }
  if (esquema.enum && esquema.enum.length > 0) {
    return esquema.enum[0];
  }

  switch (esquema.type) {
    case 'object': {
      const resultado: Record<string, unknown> = {};
      for (const [clave, prop] of Object.entries(esquema.properties ?? {})) {
        resultado[clave] = construirEjemploDesdeEsquema(prop, esquemas);
      }
      return resultado;
    }
    case 'array':
      return [];
    case 'number':
    case 'integer':
      return esquema.minimum ?? 1;
    case 'boolean':
      return false;
    case 'string':
      if (esquema.format === 'uuid') {
        return '00000000-0000-0000-0000-000000000000';
      }
      if (esquema.format === 'email') {
        return 'usuario@inmobiliaria.bo';
      }
      return '';
    default:
      return '';
  }
}

function TarjetaEndpointSwagger({
  endpoint,
  esquemas,
}: {
  endpoint: EndpointAplanado;
  esquemas: Record<string, EsquemaOpenApi>;
}) {
  const { metodo, ruta, operacion } = endpoint;
  const estilo = ESTILOS_METODO[metodo];
  const requiereSesion = Boolean(operacion.security && operacion.security.length > 0);
  const esMultipart = Boolean(operacion.requestBody?.content?.['multipart/form-data']);
  const esquemaJsonBody = operacion.requestBody?.content?.['application/json']?.schema;

  const [abierto, setAbierto] = useState(false);
  const [parametros, setParametros] = useState<Record<string, string>>(() => {
    const iniciales: Record<string, string> = {};
    for (const p of operacion.parameters ?? []) {
      if (p.schema?.default !== undefined) {
        iniciales[p.name] = String(p.schema.default);
      } else {
        iniciales[p.name] = '';
      }
    }
    return iniciales;
  });
  const [cuerpoJson, setCuerpoJson] = useState<string>(() => {
    if (!esquemaJsonBody) {
      return '';
    }
    return JSON.stringify(construirEjemploDesdeEsquema(esquemaJsonBody, esquemas), null, 2);
  });
  const [archivoMultipart, setArchivoMultipart] = useState<File | null>(null);
  const [ejecutando, setEjecutando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoPrueba | null>(null);
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const [copiadoCurl, setCopiadoCurl] = useState(false);
  const [copiadoRespuesta, setCopiadoRespuesta] = useState(false);

  function construirUrlFinal(): string {
    let url = ruta;
    const consulta = new URLSearchParams();

    for (const param of operacion.parameters ?? []) {
      const valor = (parametros[param.name] ?? '').trim();
      if (param.in === 'path') {
        url = url.replace(`{${param.name}}`, encodeURIComponent(valor || `{${param.name}}`));
      } else if (param.in === 'query' && valor.length > 0) {
        consulta.set(param.name, valor);
      }
    }

    const qs = consulta.toString();
    return qs ? `${url}?${qs}` : url;
  }

  function generarComandoCurl(): string {
    const origen = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    const url = `${origen}${construirUrlFinal()}`;
    const lineas = [`curl -X ${metodo.toUpperCase()} "${url}"`];
    if (requiereSesion) {
      lineas.push('  -b "sesion_portal_inmobiliario=<tu_cookie>"');
    }
    if (esquemaJsonBody && cuerpoJson.trim()) {
      lineas.push('  -H "Content-Type: application/json"');
      lineas.push(`  -d '${cuerpoJson.replace(/'/g, "'\\''")}'`);
    } else if (esMultipart) {
      lineas.push('  -F "archivo=@/ruta/foto.jpg"');
    }
    return lineas.join(' \\\n');
  }

  async function ejecutarPrueba(): Promise<void> {
    setErrorLocal(null);
    setResultado(null);

    for (const param of operacion.parameters ?? []) {
      if (param.in === 'path' && param.required && !(parametros[param.name] ?? '').trim()) {
        setErrorLocal(`Debes completar el parámetro de ruta «${param.name}».`);
        return;
      }
    }

    const urlFinal = construirUrlFinal();
    const opcionesFetch: RequestInit = {
      method: metodo.toUpperCase(),
      credentials: 'include',
    };

    if (esMultipart) {
      if (!archivoMultipart) {
        setErrorLocal('Selecciona una imagen JPEG, PNG o WebP para probar la carga.');
        return;
      }
      const formulario = new FormData();
      formulario.append('archivo', archivoMultipart);
      opcionesFetch.body = formulario;
    } else if (esquemaJsonBody && cuerpoJson.trim().length > 0) {
      try {
        JSON.parse(cuerpoJson);
      } catch {
        setErrorLocal('El cuerpo JSON no es válido. Revisa comillas y llaves.');
        return;
      }
      opcionesFetch.headers = { 'Content-Type': 'application/json' };
      opcionesFetch.body = cuerpoJson;
    }

    setEjecutando(true);
    const inicio = performance.now();

    try {
      const respuesta = await fetch(urlFinal, opcionesFetch);
      const duracionMs = Math.round(performance.now() - inicio);
      const tipoContenido = respuesta.headers.get('content-type') ?? '';
      let cuerpoTexto: string;
      let esJson = false;

      if (tipoContenido.includes('application/json')) {
        const datos = await respuesta.json();
        cuerpoTexto = JSON.stringify(datos, null, 2);
        esJson = true;
      } else if (tipoContenido.startsWith('image/')) {
        const blob = await respuesta.blob();
        cuerpoTexto = `[Contenido binario ${tipoContenido} · ${(blob.size / 1024).toFixed(1)} KB]`;
      } else {
        cuerpoTexto = await respuesta.text();
      }

      setResultado({
        estado: respuesta.status,
        textoEstado: respuesta.statusText,
        duracionMs,
        cuerpo: cuerpoTexto,
        esJson,
        urlEjecutada: urlFinal,
      });
    } catch {
      setErrorLocal('No se pudo conectar con el servidor al ejecutar el endpoint.');
    } finally {
      setEjecutando(false);
    }
  }

  return (
    <div className={combinarClases('overflow-hidden rounded-2xl border bg-white', estilo.borde)}>
      <button
        type="button"
        onClick={() => setAbierto((prev) => !prev)}
        aria-expanded={abierto}
        className={combinarClases(
          'flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors',
          abierto ? estilo.fondoSuave : 'hover:bg-[#faf8f4]'
        )}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:flex-nowrap">
          <span
            className={combinarClases(
              'inline-flex w-[4.2rem] shrink-0 items-center justify-center rounded-lg px-2 py-1 font-mono text-xs font-bold uppercase',
              estilo.insignia
            )}
          >
            {metodo}
          </span>
          <code className="truncate font-mono text-xs font-semibold text-[#1c1917] sm:text-sm">
            {ruta}
          </code>
          {operacion.summary ? (
            <span className="hidden truncate text-xs text-[#57534e] lg:inline">
              — {operacion.summary}
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            title={
              requiereSesion
                ? 'Requiere cookie de sesión HttpOnly'
                : 'Acceso público sin autenticación'
            }
            className={combinarClases(
              'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold',
              requiereSesion
                ? 'border-[#f3d4be] bg-[#fef3eb] text-[#9a4a1c]'
                : 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]'
            )}
          >
            {requiereSesion ? (
              <>
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">Protegido</span>
              </>
            ) : (
              <>
                <Unlock className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">Público</span>
              </>
            )}
          </span>
          <ChevronDown
            className={combinarClases(
              'h-4 w-4 text-[#57534e] transition-transform duration-200',
              abierto ? 'rotate-180 text-[#163832]' : ''
            )}
            aria-hidden="true"
          />
        </div>
      </button>

      {abierto ? (
        <div className="space-y-4 border-t border-[#ece7de] bg-[#fcfbf8] px-4 py-4 sm:px-5">
          <div>
            {operacion.summary ? (
              <p className="text-sm font-semibold text-[#1c1917]">{operacion.summary}</p>
            ) : null}
            {operacion.description ? (
              <p className="mt-1 text-xs leading-relaxed text-[#57534e]">{operacion.description}</p>
            ) : null}
          </div>

          {/* Parámetros */}
          {operacion.parameters && operacion.parameters.length > 0 ? (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold tracking-wide text-[#44403c] uppercase">
                Parámetros
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {operacion.parameters.map((param) => (
                  <div
                    key={`${param.in}-${param.name}`}
                    className="rounded-xl border border-[#e5e0d6] bg-white p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`${endpoint.clave}-${param.name}`}
                        className="font-mono text-xs font-semibold text-[#1c1917]"
                      >
                        {param.name}
                        {param.required ? <span className="text-[#b91c1c]"> *</span> : null}
                      </label>
                      <span className="rounded bg-[#f1ede4] px-1.5 py-0.5 font-mono text-[10px] text-[#57534e]">
                        {param.in} · {param.schema?.type ?? 'string'}
                      </span>
                    </div>
                    {param.description ? (
                      <p className="mt-1 text-[11px] text-[#57534e]">{param.description}</p>
                    ) : null}
                    <input
                      id={`${endpoint.clave}-${param.name}`}
                      type="text"
                      value={parametros[param.name] ?? ''}
                      onChange={(e) =>
                        setParametros((prev) => ({ ...prev, [param.name]: e.target.value }))
                      }
                      placeholder={
                        param.schema?.enum
                          ? param.schema.enum.join(' | ')
                          : param.schema?.format === 'uuid'
                            ? 'UUID del recurso'
                            : `Valor para ${param.name}`
                      }
                      className="mt-2 block w-full rounded-lg border border-[#d6d3cd] bg-[#faf8f4] px-2.5 py-1.5 font-mono text-xs text-[#1c1917] focus:border-[#163832] focus:bg-white"
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Cuerpo JSON o Archivo */}
          {esMultipart ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold tracking-wide text-[#44403c] uppercase">
                Archivo multimedia (multipart/form-data)
              </p>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setArchivoMultipart(e.target.files?.[0] ?? null)}
                className="block w-full rounded-xl border border-[#d6d3cd] bg-white px-3 py-2 text-xs text-[#1c1917]"
              />
            </div>
          ) : esquemaJsonBody ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold tracking-wide text-[#44403c] uppercase">
                Cuerpo de la solicitud (application/json)
              </p>
              <textarea
                rows={Math.min(12, Math.max(4, cuerpoJson.split('\n').length + 1))}
                value={cuerpoJson}
                onChange={(e) => setCuerpoJson(e.target.value)}
                spellCheck={false}
                className="block w-full rounded-xl border border-[#d6d3cd] bg-[#1c1917] p-3 font-mono text-xs leading-relaxed text-[#f8f6f1] focus:border-[#163832]"
              />
            </div>
          ) : null}

          {errorLocal ? (
            <p
              role="alert"
              className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs font-medium text-[#991b1b]"
            >
              {errorLocal}
            </p>
          ) : null}

          {/* Botones de acción */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={ejecutarPrueba}
              disabled={ejecutando}
              className="inline-flex min-h-[2.4rem] cursor-pointer items-center gap-2 rounded-xl bg-[#163832] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0f2924] disabled:opacity-65"
            >
              {ejecutando ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Ejecutando...</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Probar endpoint</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(generarComandoCurl());
                  setCopiadoCurl(true);
                  window.setTimeout(() => setCopiadoCurl(false), 1800);
                } catch {
                  // Ignorar si el navegador bloquea el portapapeles
                }
              }}
              className="inline-flex min-h-[2.4rem] cursor-pointer items-center gap-1.5 rounded-xl border border-[#d6d3cd] bg-white px-3.5 py-2 text-xs font-semibold text-[#44403c] transition-colors hover:border-[#163832] hover:text-[#163832]"
            >
              {copiadoCurl ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#166534]" aria-hidden="true" />
                  <span>cURL copiado</span>
                </>
              ) : (
                <>
                  <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copiar cURL</span>
                </>
              )}
            </button>
          </div>

          {/* Resultado en vivo */}
          {resultado ? (
            <div className="overflow-hidden rounded-xl border border-[#d6d3cd] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ece7de] bg-[#f8f6f1] px-3.5 py-2">
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className={combinarClases(
                      'rounded-md px-2 py-0.5 font-mono font-bold',
                      resultado.estado >= 200 && resultado.estado < 300
                        ? 'bg-[#dcfce7] text-[#166534]'
                        : resultado.estado >= 400
                          ? 'bg-[#fee2e2] text-[#991b1b]'
                          : 'bg-[#e0f2fe] text-[#075985]'
                    )}
                  >
                    HTTP {resultado.estado}
                  </span>
                  <span className="font-mono text-[#57534e]">{resultado.duracionMs} ms</span>
                  <code className="hidden truncate font-mono text-[11px] text-[#78716c] sm:inline">
                    {resultado.urlEjecutada}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(resultado.cuerpo);
                      setCopiadoRespuesta(true);
                      window.setTimeout(() => setCopiadoRespuesta(false), 1800);
                    } catch {
                      // Ignorar
                    }
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#163832] hover:underline"
                >
                  {copiadoRespuesta ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copiar respuesta</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="max-h-80 overflow-auto bg-[#1c1917] p-3.5 font-mono text-xs leading-relaxed text-[#f8f6f1]">
                {resultado.cuerpo}
              </pre>
            </div>
          ) : null}

          {/* Respuestas documentadas */}
          {operacion.responses ? (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold tracking-wide text-[#44403c] uppercase">
                Respuestas documentadas
              </p>
              <div className="divide-y divide-[#ece7de] rounded-xl border border-[#e5e0d6] bg-white">
                {Object.entries(operacion.responses).map(([codigo, info]) => (
                  <div key={codigo} className="flex items-start gap-3 px-3 py-2 text-xs">
                    <span
                      className={combinarClases(
                        'shrink-0 rounded px-1.5 py-0.5 font-mono font-bold',
                        codigo.startsWith('2')
                          ? 'bg-[#dcfce7] text-[#166534]'
                          : 'bg-[#fef3c7] text-[#92400e]'
                      )}
                    >
                      {codigo}
                    </span>
                    <span className="text-[#44403c]">{info.description}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Explorador interactivo OpenAPI 3.0 / Swagger UI ligero, sin dependencias externas,
 * alimentado en vivo desde `GET /api/openapi` y compatible con CSP estricta (`default-src 'self'`).
 */
export function VisorSwagger() {
  const [spec, setSpec] = useState<DocumentoOpenApi | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtroTexto, setFiltroTexto] = useState('');
  const [tagActivo, setTagActivo] = useState<string>('TODOS');
  const [esquemasAbiertos, setEsquemasAbiertos] = useState(false);

  useEffect(() => {
    let cancelado = false;

    async function cargarSpec() {
      try {
        const respuesta = await fetch('/api/openapi', { cache: 'no-store' });
        if (!respuesta.ok) {
          throw new Error('No se pudo obtener /api/openapi');
        }
        const datos = (await respuesta.json()) as DocumentoOpenApi;
        if (!cancelado) {
          setSpec(datos);
        }
      } catch {
        if (!cancelado) {
          setError('No se pudo cargar la especificación OpenAPI desde /api/openapi.');
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    }

    void cargarSpec();
    return () => {
      cancelado = true;
    };
  }, []);

  const endpoints = useMemo<EndpointAplanado[]>(() => {
    if (!spec) {
      return [];
    }
    const lista: EndpointAplanado[] = [];
    const ordenMetodos: MetodoHttp[] = ['get', 'post', 'put', 'patch', 'delete'];

    for (const [ruta, metodos] of Object.entries(spec.paths)) {
      for (const metodo of ordenMetodos) {
        const operacion = metodos[metodo];
        if (!operacion) {
          continue;
        }
        lista.push({
          clave: `${metodo}-${ruta}`,
          metodo,
          ruta,
          etiqueta: operacion.tags?.[0] ?? 'General',
          operacion,
        });
      }
    }
    return lista;
  }, [spec]);

  const gruposFiltrados = useMemo(() => {
    if (!spec) {
      return [];
    }
    const termino = filtroTexto.trim().toLowerCase();
    const filtrados = endpoints.filter((ep) => {
      if (tagActivo !== 'TODOS' && ep.etiqueta !== tagActivo) {
        return false;
      }
      if (!termino) {
        return true;
      }
      return (
        ep.ruta.toLowerCase().includes(termino) ||
        ep.metodo.includes(termino) ||
        (ep.operacion.summary ?? '').toLowerCase().includes(termino) ||
        ep.etiqueta.toLowerCase().includes(termino)
      );
    });

    const mapa = new Map<string, EndpointAplanado[]>();
    for (const ep of filtrados) {
      const actual = mapa.get(ep.etiqueta) ?? [];
      actual.push(ep);
      mapa.set(ep.etiqueta, actual);
    }

    const ordenTags = (spec.tags ?? []).map((t) => t.name);
    return Array.from(mapa.entries()).sort((a, b) => {
      const ia = ordenTags.indexOf(a[0]);
      const ib = ordenTags.indexOf(b[0]);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
  }, [spec, endpoints, filtroTexto, tagActivo]);

  if (cargando) {
    return (
      <div className="flex items-center justify-center gap-2.5 py-20 text-sm font-medium text-[#57534e]">
        <Loader2 className="h-5 w-5 animate-spin text-[#163832]" aria-hidden="true" />
        <span>Cargando especificación OpenAPI 3.0 de InmoAndes...</span>
      </div>
    );
  }

  if (error || !spec) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#991b1b]"
      >
        {error ?? 'Especificación OpenAPI no disponible.'}
      </div>
    );
  }

  const esquemas = spec.components?.schemas ?? {};

  return (
    <div className="space-y-6">
      {/* Encabezado OpenAPI */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ece7de] pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-2xl font-semibold text-[#1c1917] sm:text-3xl">
              {spec.info.title}
            </h1>
            <span className="rounded-full bg-[#163832] px-2.5 py-0.5 font-mono text-xs font-semibold text-white">
              v{spec.info.version}
            </span>
            <span className="rounded-full border border-[#d6d3cd] bg-[#f8f6f1] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#57534e]">
              OAS {spec.openapi}
            </span>
          </div>
          {spec.info.description ? (
            <p className="max-w-3xl text-sm leading-relaxed text-[#57534e]">
              {spec.info.description}
            </p>
          ) : null}
        </div>

        <a
          href="/api/openapi"
          download="openapi-inmoandes.json"
          className="inline-flex items-center gap-2 rounded-xl border border-[#d6d3cd] bg-[#f8f6f1] px-3.5 py-2 text-xs font-semibold text-[#1c1917] transition-colors hover:border-[#163832] hover:text-[#163832]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Descargar openapi.json</span>
        </a>
      </div>

      {/* Buscador y filtros por grupo */}
      <div className="space-y-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#57534e]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filtroTexto}
            onChange={(e) => setFiltroTexto(e.target.value)}
            placeholder="Filtrar endpoints por ruta, método o descripción (ej. propiedades, post, usuarios)..."
            className="block min-h-[2.65rem] w-full rounded-xl border border-[#d6d3cd] bg-[#faf8f4] py-2 pr-4 pl-10 text-sm text-[#1c1917] placeholder:text-[#78716c] focus:border-[#163832] focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTagActivo('TODOS')}
            className={combinarClases(
              'cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
              tagActivo === 'TODOS'
                ? 'border-[#163832] bg-[#163832] text-white'
                : 'border-[#d6d3cd] bg-white text-[#44403c] hover:border-[#163832]'
            )}
          >
            Todos ({endpoints.length})
          </button>
          {(spec.tags ?? []).map((tag) => (
            <button
              key={tag.name}
              type="button"
              onClick={() => setTagActivo(tag.name)}
              className={combinarClases(
                'cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
                tagActivo === tag.name
                  ? 'border-[#163832] bg-[#163832] text-white'
                  : 'border-[#d6d3cd] bg-white text-[#44403c] hover:border-[#163832]'
              )}
            >
              {tag.name}
            </button>
          ))}
        </div>
      </div>

      {/* Listado de grupos y endpoints */}
      <div className="space-y-6">
        {gruposFiltrados.length === 0 ? (
          <p className="rounded-xl border border-[#ece7de] bg-[#faf8f4] px-4 py-8 text-center text-sm text-[#57534e]">
            No se encontraron endpoints que coincidan con «{filtroTexto}».
          </p>
        ) : (
          gruposFiltrados.map(([nombreGrupo, items]) => {
            const descripcionGrupo = spec.tags?.find((t) => t.name === nombreGrupo)?.description;
            return (
              <section key={nombreGrupo} className="space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-serif text-lg font-semibold text-[#1c1917]">{nombreGrupo}</h2>
                  {descripcionGrupo ? (
                    <p className="text-xs text-[#57534e]">{descripcionGrupo}</p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  {items.map((ep) => (
                    <TarjetaEndpointSwagger key={ep.clave} endpoint={ep} esquemas={esquemas} />
                  ))}
                </div>
              </section>
            );
          })
        )}
      </div>

      {/* Esquemas OpenAPI */}
      <section className="rounded-2xl border border-[#d6d3cd] bg-[#faf8f4] p-4">
        <button
          type="button"
          onClick={() => setEsquemasAbiertos((prev) => !prev)}
          aria-expanded={esquemasAbiertos}
          className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
        >
          <span className="inline-flex items-center gap-2 font-serif text-base font-semibold text-[#1c1917]">
            <FileJson className="h-4 w-4 text-[#163832]" aria-hidden="true" />
            <span>Esquemas de datos (Components / Schemas · {Object.keys(esquemas).length})</span>
          </span>
          <ChevronDown
            className={combinarClases(
              'h-4 w-4 text-[#57534e] transition-transform duration-200',
              esquemasAbiertos ? 'rotate-180' : ''
            )}
            aria-hidden="true"
          />
        </button>

        {esquemasAbiertos ? (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {Object.entries(esquemas).map(([nombre, definicion]) => (
              <div
                key={nombre}
                className="overflow-hidden rounded-xl border border-[#d6d3cd] bg-white"
              >
                <div className="border-b border-[#ece7de] bg-[#f8f6f1] px-3.5 py-2 font-mono text-xs font-bold text-[#163832]">
                  {nombre}
                </div>
                <pre className="max-h-60 overflow-auto p-3 font-mono text-[11px] leading-relaxed text-[#44403c]">
                  {JSON.stringify(definicion, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
