import 'dotenv/config';

import {
  DecisionRevision,
  EstadoPropiedad,
  Prisma,
  PrismaClient,
  RolUsuario,
} from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const TIPO_CAMBIO_SEMILLA = new Prisma.Decimal('12.0900');
const TIPO_CAMBIO_COMPRA_SEMILLA = new Prisma.Decimal('12.0900');
const FECHA_TIPO_CAMBIO_SEMILLA = new Date('2026-12-07T19:34:03.847Z');
const RONDAS_BCRYPT = 12;

function calcularPrecioBob(precioUsd: Prisma.Decimal, tipoCambio: Prisma.Decimal): Prisma.Decimal {
  return precioUsd.mul(tipoCambio).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

const GALERIA_SEMILLA = [
  {
    id: '60000000-0000-4000-8000-000000000001',
    propiedadId: '40000000-0000-4000-8000-000000000001',
    url: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80',
    orden: 0,
  },
  {
    id: '60000000-0000-4000-8000-000000000002',
    propiedadId: '40000000-0000-4000-8000-000000000001',
    url: 'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80',
    orden: 1,
  },
  {
    id: '60000000-0000-4000-8000-000000000003',
    propiedadId: '40000000-0000-4000-8000-000000000001',
    url: 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=80',
    orden: 2,
  },
  {
    id: '60000000-0000-4000-8000-000000000004',
    propiedadId: '40000000-0000-4000-8000-000000000002',
    url: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80',
    orden: 0,
  },
  {
    id: '60000000-0000-4000-8000-000000000005',
    propiedadId: '40000000-0000-4000-8000-000000000002',
    url: 'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1200&q=80',
    orden: 1,
  },
  {
    id: '60000000-0000-4000-8000-000000000006',
    propiedadId: '40000000-0000-4000-8000-000000000008',
    url: 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=80',
    orden: 0,
  },
  {
    id: '60000000-0000-4000-8000-000000000007',
    propiedadId: '40000000-0000-4000-8000-000000000008',
    url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
    orden: 1,
  },
];

async function poblarGaleriaInicial(): Promise<void> {
  for (const foto of GALERIA_SEMILLA) {
    const existePropiedad = await prisma.propiedad.findUnique({
      where: { id: foto.propiedadId },
      select: { id: true },
    });
    if (!existePropiedad) {
      continue;
    }
    await prisma.imagenPropiedad.upsert({
      where: { id: foto.id },
      update: {
        propiedadId: foto.propiedadId,
        url: foto.url,
        orden: foto.orden,
      },
      create: foto,
    });
  }
}

const TELEFONOS_INICIALES: Array<{ correo: string; telefono: string }> = [
  { correo: 'supervisor@inmobiliaria.bo', telefono: '+591 71548290' },
  { correo: 'agente.carlos@inmobiliaria.bo', telefono: '+591 72045618' },
  { correo: 'agente.lucia@inmobiliaria.bo', telefono: '+591 76491205' },
];

async function poblarTelefonosIniciales(): Promise<number> {
  let actualizados = 0;
  for (const registro of TELEFONOS_INICIALES) {
    const resultado = await prisma.usuario.updateMany({
      where: {
        correo: registro.correo,
        telefono: null,
      },
      data: {
        telefono: registro.telefono,
      },
    });
    actualizados += resultado.count;
  }
  return actualizados;
}

async function ejecutarSemilla(): Promise<void> {
  const soloSiVacio = process.argv.includes('--si-vacio');
  if (soloSiVacio) {
    const totalUsuarios = await prisma.usuario.count();
    if (totalUsuarios > 0) {
      const totalGaleria = await prisma.imagenPropiedad.count();
      if (totalGaleria === 0) {
        await poblarGaleriaInicial();
        console.warn(
          'Galería inicial de propiedades destacadas poblada sin alterar datos existentes.'
        );
      }

      const telefonosActualizados = await poblarTelefonosIniciales();
      if (telefonosActualizados > 0) {
        console.warn(
          `Teléfonos de contacto iniciales asignados a ${telefonosActualizados} usuario(s) sin alterar números personalizados.`
        );
      } else if (totalGaleria > 0) {
        console.warn(
          `Base de datos ya inicializada (${totalUsuarios} usuarios existentes); se omite semilla automática.`
        );
      }
      return;
    }
  }

  // 1. Usuarios iniciales (1 Supervisor y 2 Agentes)
  const hashSupervisor = await bcrypt.hash('Supervisor2026!', RONDAS_BCRYPT);
  const hashAgente = await bcrypt.hash('Agente2026!', RONDAS_BCRYPT);

  const supervisor = await prisma.usuario.upsert({
    where: { correo: 'supervisor@inmobiliaria.bo' },
    update: {
      nombreCompleto: 'Andrea Vargas Torrez',
      telefono: '+591 71548290',
      rol: RolUsuario.SUPERVISOR,
      activo: true,
    },
    create: {
      id: '10000000-0000-4000-8000-000000000001',
      nombreCompleto: 'Andrea Vargas Torrez',
      correo: 'supervisor@inmobiliaria.bo',
      telefono: '+591 71548290',
      contrasenaHash: hashSupervisor,
      rol: RolUsuario.SUPERVISOR,
      activo: true,
    },
  });

  const agenteCarlos = await prisma.usuario.upsert({
    where: { correo: 'agente.carlos@inmobiliaria.bo' },
    update: {
      nombreCompleto: 'Carlos Mendoza Rojas',
      telefono: '+591 72045618',
      rol: RolUsuario.AGENTE,
      activo: true,
    },
    create: {
      id: '10000000-0000-4000-8000-000000000002',
      nombreCompleto: 'Carlos Mendoza Rojas',
      correo: 'agente.carlos@inmobiliaria.bo',
      telefono: '+591 72045618',
      contrasenaHash: hashAgente,
      rol: RolUsuario.AGENTE,
      activo: true,
    },
  });

  const agenteLucia = await prisma.usuario.upsert({
    where: { correo: 'agente.lucia@inmobiliaria.bo' },
    update: {
      nombreCompleto: 'Lucía Quispe Mamani',
      telefono: '+591 76491205',
      rol: RolUsuario.AGENTE,
      activo: true,
    },
    create: {
      id: '10000000-0000-4000-8000-000000000003',
      nombreCompleto: 'Lucía Quispe Mamani',
      correo: 'agente.lucia@inmobiliaria.bo',
      telefono: '+591 76491205',
      contrasenaHash: hashAgente,
      rol: RolUsuario.AGENTE,
      activo: true,
    },
  });

  // 2. Categorías inmobiliarias
  const definicionCategorias = [
    {
      id: '20000000-0000-4000-8000-000000000001',
      nombre: 'Casa',
      descripcion: 'Viviendas unifamiliares, chalets y residencias independientes.',
    },
    {
      id: '20000000-0000-4000-8000-000000000002',
      nombre: 'Departamento',
      descripcion: 'Departamentos en edificio, dúplex y penthouses urbanos.',
    },
    {
      id: '20000000-0000-4000-8000-000000000003',
      nombre: 'Terreno',
      descripcion: 'Lotes urbanos, urbanizaciones y terrenos para inversión o construcción.',
    },
    {
      id: '20000000-0000-4000-8000-000000000004',
      nombre: 'Oficina',
      descripcion: 'Espacios corporativos y consultorios en zonas empresariales.',
    },
    {
      id: '20000000-0000-4000-8000-000000000005',
      nombre: 'Local comercial',
      descripcion: 'Espacios a pie de calle y galerías para comercio o gastronomía.',
    },
    {
      id: '20000000-0000-4000-8000-000000000006',
      nombre: 'Quinta',
      descripcion: 'Casas de campo y propiedades recreativas con amplias áreas verdes.',
    },
  ];

  const mapaCategorias = new Map<string, string>();
  for (const cat of definicionCategorias) {
    const registro = await prisma.categoria.upsert({
      where: { nombre: cat.nombre },
      update: { descripcion: cat.descripcion },
      create: cat,
    });
    mapaCategorias.set(registro.nombre, registro.id);
  }

  const obtenerCategoriaId = (nombre: string): string => {
    const id = mapaCategorias.get(nombre);
    if (!id) {
      throw new Error(`No se encontró la categoría sembrada: ${nombre}`);
    }
    return id;
  };

  // 3. Registro inicial del tipo de cambio oficial (respaldo histórico inicial verificado con BCB)
  await prisma.tipoCambioOficial.upsert({
    where: { id: '30000000-0000-4000-8000-000000000001' },
    update: {
      valorVenta: TIPO_CAMBIO_SEMILLA,
      valorCompra: TIPO_CAMBIO_COMPRA_SEMILLA,
      fechaReferencia: FECHA_TIPO_CAMBIO_SEMILLA,
      fuente: 'Banco Central de Bolivia (bcb.gob.bo)',
    },
    create: {
      id: '30000000-0000-4000-8000-000000000001',
      valorVenta: TIPO_CAMBIO_SEMILLA,
      valorCompra: TIPO_CAMBIO_COMPRA_SEMILLA,
      fechaReferencia: FECHA_TIPO_CAMBIO_SEMILLA,
      fuente: 'Banco Central de Bolivia (bcb.gob.bo)',
      consultadoEn: FECHA_TIPO_CAMBIO_SEMILLA,
    },
  });

  // 4. Propiedades realistas en Bolivia distribuidas en los 4 estados (13 en total)
  const propiedadesSemilla: Array<{
    id: string;
    titulo: string;
    imagenPrincipal: string | null;
    fechaPublicacion: Date | null;
    ciudad: string;
    zona: string;
    agenteId: string;
    descripcion: string;
    categoriaNombre: string;
    precioUsd: string;
    estado: EstadoPropiedad;
  }> = [
    // --- APROBADAS (7) ---
    {
      id: '40000000-0000-4000-8000-000000000001',
      titulo: 'Casa minimalista con jardín interior en Calacoto',
      imagenPrincipal:
        'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
      fechaPublicacion: new Date('2026-11-18T15:00:00.000Z'),
      ciudad: 'La Paz',
      zona: 'Calacoto',
      agenteId: agenteCarlos.id,
      descripcion:
        'Residencia de 340 m² construidos sobre 420 m² de terreno. Cuenta con cuatro dormitorios (dos en suite), escritorio independiente, cocina equipada con isla de cuarzo, calefacción central a gas, jardín soleado orientado al norte y garaje cubierto para dos vehículos a tres cuadras de la calle 21.',
      categoriaNombre: 'Casa',
      precioUsd: '285000.00',
      estado: EstadoPropiedad.APROBADA,
    },
    {
      id: '40000000-0000-4000-8000-000000000002',
      titulo: 'Departamento panorámico de 3 dormitorios en Equipetrol',
      imagenPrincipal:
        'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80',
      fechaPublicacion: new Date('2026-11-21T16:30:00.000Z'),
      ciudad: 'Santa Cruz de la Sierra',
      zona: 'Equipetrol Norte',
      agenteId: agenteLucia.id,
      descripcion:
        'Departamento de 158 m² en piso 11 con balcón corrido y vista abierta a la ciudad. Incluye suite principal con vestidor, cocina integrada con muebles altos y bajos, área de servicio completa, dos parqueos en subsuelo, baulera y acceso a piscina temperada, gimnasio y churrasquera social.',
      categoriaNombre: 'Departamento',
      precioUsd: '165000.00',
      estado: EstadoPropiedad.APROBADA,
    },
    {
      id: '40000000-0000-4000-8000-000000000003',
      titulo: 'Residencia familiar con piscina en condominio del Urubó',
      imagenPrincipal:
        'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
      fechaPublicacion: new Date('2026-11-24T14:15:00.000Z'),
      ciudad: 'Santa Cruz de la Sierra',
      zona: 'Urubó',
      agenteId: agenteCarlos.id,
      descripcion:
        'Elegante casa de estreno de 410 m² construidos en condominio cerrado con seguridad 24/7. Ofrece sala de estar a doble altura, galería techada con churrasquera, piscina privada, cuatro suites con aire acondicionado instalado y amplio jardín paisajístico rodeado de vegetación.',
      categoriaNombre: 'Casa',
      precioUsd: '340000.00',
      estado: EstadoPropiedad.APROBADA,
    },
    {
      id: '40000000-0000-4000-8000-000000000004',
      titulo: 'Departamento dúplex iluminado cerca del Parque Fidel Anze',
      imagenPrincipal:
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
      fechaPublicacion: new Date('2026-11-27T18:00:00.000Z'),
      ciudad: 'Cochabamba',
      zona: 'Cala Cala',
      agenteId: agenteLucia.id,
      descripcion:
        'Dúplex moderno de 142 m² con excelente iluminación natural todo el día. Planta baja con living comedor, cocina cerrada con comedor de diario y baño de visitas; planta alta con tres dormitorios, sala familiar y terraza privada con vista a la cordillera del Tunari. Incluye parqueo y depósito.',
      categoriaNombre: 'Departamento',
      precioUsd: '128500.00',
      estado: EstadoPropiedad.APROBADA,
    },
    {
      id: '40000000-0000-4000-8000-000000000005',
      titulo: 'Oficina corporativa equipada en torre empresarial de Sopocachi',
      imagenPrincipal:
        'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
      fechaPublicacion: new Date('2026-11-29T13:45:00.000Z'),
      ciudad: 'La Paz',
      zona: 'Sopocachi',
      agenteId: agenteCarlos.id,
      descripcion:
        'Oficina lista para operar de 92 m² ubicada a pasos de la Plaza Abaroa. Dispone de recepción, sala de reuniones con mamparas acústicas de vidrio templado, espacio abierto para diez puestos de trabajo, cocineta, dos baños privados y cableado estructurado categoría 6A.',
      categoriaNombre: 'Oficina',
      precioUsd: '98000.00',
      estado: EstadoPropiedad.APROBADA,
    },
    {
      id: '40000000-0000-4000-8000-000000000006',
      titulo: 'Terreno urbanizado en esquina con todos los servicios',
      imagenPrincipal:
        'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80',
      fechaPublicacion: new Date('2026-12-01T15:20:00.000Z'),
      ciudad: 'Cochabamba',
      zona: 'Queru Queru',
      agenteId: agenteLucia.id,
      descripcion:
        'Lote plano de 360 m² en esquina sobre calle asfaltada con 15 metros de frente y 24 metros de fondo. Cuenta con alcantarillado, agua potable, gas domiciliario, energía eléctrica trifásica y documentación al día en Derechos Reales, ideal para proyecto residencial o vivienda unifamiliar.',
      categoriaNombre: 'Terreno',
      precioUsd: '74000.00',
      estado: EstadoPropiedad.APROBADA,
    },
    {
      id: '40000000-0000-4000-8000-000000000007',
      titulo: 'Local comercial sobre avenida principal de Ciudad Satélite',
      imagenPrincipal: null,
      fechaPublicacion: new Date('2026-12-02T19:10:00.000Z'),
      ciudad: 'El Alto',
      zona: 'Ciudad Satélite',
      agenteId: agenteCarlos.id,
      descripcion:
        'Amplio local comercial de 110 m² a pie de calle en zona de alto flujo peatonal y vehicular, cerca del teleférico amarillo. Cuenta con vitrina metálica enrollable, baño privado, depósito posterior y medidor independiente de electricidad comercial.',
      categoriaNombre: 'Local comercial',
      precioUsd: '89500.00',
      estado: EstadoPropiedad.APROBADA,
    },

    // --- EN_REVISION (2) ---
    {
      id: '40000000-0000-4000-8000-000000000008',
      titulo: 'Casa patrimonial remodelada con patio central en Sucre',
      imagenPrincipal:
        'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
      fechaPublicacion: null,
      ciudad: 'Sucre',
      zona: 'Zona Central',
      agenteId: agenteLucia.id,
      descripcion:
        'Vivienda de estilo republicano restaurada con 290 m² construidos a cuatro cuadras de la Plaza 25 de Mayo. Conserva galerías de madera tallada, patio empedrado con fuente y cinco habitaciones adaptables para residencia familiar o hotel boutique.',
      categoriaNombre: 'Casa',
      precioUsd: '192000.00',
      estado: EstadoPropiedad.EN_REVISION,
    },
    {
      id: '40000000-0000-4000-8000-000000000009',
      titulo: 'Quinta con parrillero y árboles frutales en Las Panosas',
      imagenPrincipal:
        'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80',
      fechaPublicacion: null,
      ciudad: 'Tarija',
      zona: 'Las Panosas',
      agenteId: agenteCarlos.id,
      descripcion:
        'Propiedad campestre de 1.200 m² de terreno con vivienda principal de tres dormitorios, horno de barro, parrillero cubierto, cancha multifuncional y parrales productivos. Acceso pavimentado a 15 minutos del centro de Tarija.',
      categoriaNombre: 'Quinta',
      precioUsd: '155000.00',
      estado: EstadoPropiedad.EN_REVISION,
    },

    // --- DEVUELTA (2) ---
    {
      id: '40000000-0000-4000-8000-000000000010',
      titulo: 'Departamento de 2 dormitorios con garaje en Miraflores',
      imagenPrincipal:
        'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
      fechaPublicacion: null,
      ciudad: 'La Paz',
      zona: 'Miraflores',
      agenteId: agenteCarlos.id,
      descripcion:
        'Departamento soleado cerca del Estadio Hernando Siles con dos dormitorios, living comedor, cocina amoblada, lavandería y parqueo subterráneo en edificio con ascensor y portería las 24 horas.',
      categoriaNombre: 'Departamento',
      precioUsd: '112000.00',
      estado: EstadoPropiedad.DEVUELTA,
    },
    {
      id: '40000000-0000-4000-8000-000000000011',
      titulo: 'Local comercial con mezzanine en avenida San Martín',
      imagenPrincipal:
        'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
      fechaPublicacion: null,
      ciudad: 'Santa Cruz de la Sierra',
      zona: 'Equipetrol',
      agenteId: agenteLucia.id,
      descripcion:
        'Local comercial de 135 m² distribuidos en planta baja y mezzanine, ideal para showroom, cafetería de especialidad o tienda de diseño en corredor gastronómico de alta plusvalía.',
      categoriaNombre: 'Local comercial',
      precioUsd: '145000.00',
      estado: EstadoPropiedad.DEVUELTA,
    },

    // --- BORRADOR (2) ---
    {
      id: '40000000-0000-4000-8000-000000000012',
      titulo: 'Casa amplia de dos plantas en Achumani',
      imagenPrincipal:
        'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80',
      fechaPublicacion: null,
      ciudad: 'La Paz',
      zona: 'Achumani',
      agenteId: agenteCarlos.id,
      descripcion:
        'Casa familiar de dos niveles en calle tranquila de Achumani, tres dormitorios con roperos empotrados, sala de juegos, parrillero techado y parqueo para tres vehículos.',
      categoriaNombre: 'Casa',
      precioUsd: '230000.00',
      estado: EstadoPropiedad.BORRADOR,
    },
    {
      id: '40000000-0000-4000-8000-000000000013',
      titulo: 'Terreno comercial sobre carretera al norte km 9',
      imagenPrincipal: null,
      fechaPublicacion: null,
      ciudad: 'Santa Cruz de la Sierra',
      zona: 'Zona Norte',
      agenteId: agenteLucia.id,
      descripcion:
        'Terreno de 850 m² con amplio frente sobre vía de alto tráfico hacia el norte integrado, apto para galpón logístico, concesionaria o plaza comercial.',
      categoriaNombre: 'Terreno',
      precioUsd: '118000.00',
      estado: EstadoPropiedad.BORRADOR,
    },
  ];

  for (const prop of propiedadesSemilla) {
    const precioUsdDecimal = new Prisma.Decimal(prop.precioUsd);
    const precioBobDecimal = calcularPrecioBob(precioUsdDecimal, TIPO_CAMBIO_SEMILLA);
    const categoriaId = obtenerCategoriaId(prop.categoriaNombre);

    await prisma.propiedad.upsert({
      where: { id: prop.id },
      update: {
        titulo: prop.titulo,
        imagenPrincipal: prop.imagenPrincipal,
        fechaPublicacion: prop.fechaPublicacion,
        ciudad: prop.ciudad,
        zona: prop.zona,
        agenteId: prop.agenteId,
        descripcion: prop.descripcion,
        categoriaId,
        precioUsd: precioUsdDecimal,
        tipoCambioAplicado: TIPO_CAMBIO_SEMILLA,
        precioBob: precioBobDecimal,
        fechaTipoCambio: FECHA_TIPO_CAMBIO_SEMILLA,
        estado: prop.estado,
      },
      create: {
        id: prop.id,
        titulo: prop.titulo,
        imagenPrincipal: prop.imagenPrincipal,
        fechaPublicacion: prop.fechaPublicacion,
        ciudad: prop.ciudad,
        zona: prop.zona,
        agenteId: prop.agenteId,
        descripcion: prop.descripcion,
        categoriaId,
        precioUsd: precioUsdDecimal,
        tipoCambioAplicado: TIPO_CAMBIO_SEMILLA,
        precioBob: precioBobDecimal,
        fechaTipoCambio: FECHA_TIPO_CAMBIO_SEMILLA,
        estado: prop.estado,
      },
    });
  }

  // 5. Historial de revisiones (7 aprobaciones + 2 devoluciones con observaciones detalladas)
  const revisionesSemilla: Array<{
    id: string;
    propiedadId: string;
    decision: DecisionRevision;
    observaciones: string | null;
    creadoEn: Date;
  }> = [
    {
      id: '50000000-0000-4000-8000-000000000001',
      propiedadId: '40000000-0000-4000-8000-000000000001',
      decision: DecisionRevision.APROBADA,
      observaciones: 'Información completa, fotografías nítidas y precio consistente con la zona.',
      creadoEn: new Date('2026-11-18T15:00:00.000Z'),
    },
    {
      id: '50000000-0000-4000-8000-000000000002',
      propiedadId: '40000000-0000-4000-8000-000000000002',
      decision: DecisionRevision.APROBADA,
      observaciones: 'Publicación verificada y aprobada para portal público.',
      creadoEn: new Date('2026-11-21T16:30:00.000Z'),
    },
    {
      id: '50000000-0000-4000-8000-000000000003',
      propiedadId: '40000000-0000-4000-8000-000000000003',
      decision: DecisionRevision.APROBADA,
      observaciones: 'Descripción detallada y ubicación validada.',
      creadoEn: new Date('2026-11-24T14:15:00.000Z'),
    },
    {
      id: '50000000-0000-4000-8000-000000000004',
      propiedadId: '40000000-0000-4000-8000-000000000004',
      decision: DecisionRevision.APROBADA,
      observaciones: null,
      creadoEn: new Date('2026-11-27T18:00:00.000Z'),
    },
    {
      id: '50000000-0000-4000-8000-000000000005',
      propiedadId: '40000000-0000-4000-8000-000000000005',
      decision: DecisionRevision.APROBADA,
      observaciones: 'Aprobada sin observaciones.',
      creadoEn: new Date('2026-11-29T13:45:00.000Z'),
    },
    {
      id: '50000000-0000-4000-8000-000000000006',
      propiedadId: '40000000-0000-4000-8000-000000000006',
      decision: DecisionRevision.APROBADA,
      observaciones: 'Documentación y servicios básicos confirmados en la descripción.',
      creadoEn: new Date('2026-12-01T15:20:00.000Z'),
    },
    {
      id: '50000000-0000-4000-8000-000000000007',
      propiedadId: '40000000-0000-4000-8000-000000000007',
      decision: DecisionRevision.APROBADA,
      observaciones: 'Aprobada; se permite publicación sin imagen principal.',
      creadoEn: new Date('2026-12-02T19:10:00.000Z'),
    },
    {
      id: '50000000-0000-4000-8000-000000000008',
      propiedadId: '40000000-0000-4000-8000-000000000010',
      decision: DecisionRevision.DEVUELTA,
      observaciones:
        'Falta especificar la superficie total construida en metros cuadrados y aclarar si las expensas mensuales incluyen el servicio de agua y garaje.',
      creadoEn: new Date('2026-12-03T16:00:00.000Z'),
    },
    {
      id: '50000000-0000-4000-8000-000000000009',
      propiedadId: '40000000-0000-4000-8000-000000000011',
      decision: DecisionRevision.DEVUELTA,
      observaciones:
        'Indica el metraje exacto del frente comercial y detalla si el local cuenta con instalación de extracción para rubro gastronómico.',
      creadoEn: new Date('2026-12-04T11:30:00.000Z'),
    },
  ];

  for (const rev of revisionesSemilla) {
    await prisma.revision.upsert({
      where: { id: rev.id },
      update: {
        propiedadId: rev.propiedadId,
        supervisorId: supervisor.id,
        decision: rev.decision,
        observaciones: rev.observaciones,
        creadoEn: rev.creadoEn,
      },
      create: {
        id: rev.id,
        propiedadId: rev.propiedadId,
        supervisorId: supervisor.id,
        decision: rev.decision,
        observaciones: rev.observaciones,
        creadoEn: rev.creadoEn,
      },
    });
  }

  // 6. Galería secundaria de fotografías para propiedades destacadas
  await poblarGaleriaInicial();

  console.warn(
    `Semilla ejecutada correctamente: 3 usuarios, ${definicionCategorias.length} categorías, ${propiedadesSemilla.length} propiedades, ${revisionesSemilla.length} revisiones, ${GALERIA_SEMILLA.length} fotos de galería y 1 tipo de cambio oficial.`
  );
}

ejecutarSemilla()
  .catch((error: unknown) => {
    console.error('Error al ejecutar la semilla de base de datos:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
