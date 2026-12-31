'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { listarOrdenes } from '@/services/ordenes.service';
import { obtenerUrlResultado } from '@/services/resultados.service';
import { SlaBadge } from '@/components/ui/SlaBadge';
import OrdenQrCard from '@/components/ordenes/OrdenQrCard';
import {
  Search,
  RefreshCw,
  Eye,
  FileText,
  Printer,
  RotateCcw,
  Users,
  ListOrdered,
  QrCode,
} from 'lucide-react';

interface ResultadoResumen {
  id: string;
  nombre_archivo: string;
  ruta_archivo: string;
  fecha_carga: string | null;
}

interface OrdenItem {
  id: string;
  codigo_orden: string;
  tipo_muestra: string;
  examenes_solicitados: string;
  tipo_solicitud?: string | null;
  medico_solicitante?: string | null;
  estado: string | null;
  fecha_toma: string | null;
  fecha_limite_sla: string | null;
  token_acceso_qr?: string | null;
  pacientes: {
    id?: string;
    cedula: string;
    nombres: string;
    apellidos: string;
  } | null;
  laboratorios_externos: {
    id?: number;
    nombre: string;
    tiempo_sla_horas: number;
  } | null;
  resultados?: ResultadoResumen[];
}

export default function OrdenesPage() {
  const [ordenes, setOrdenes] = useState<OrdenItem[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [abriendoId, setAbriendoId] = useState<string | null>(null);
  const [ordenQrModal, setOrdenQrModal] = useState<OrdenItem | null>(null);

  const [pestana, setPestana] = useState<'resultados' | 'pedidos'>('pedidos');
  const [vistaAgrupada, setVistaAgrupada] = useState<'orden' | 'paciente'>('orden');

  const [busqueda, setBusqueda] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [tipoSolicitudFiltro, setTipoSolicitudFiltro] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  const cargarOrdenes = useCallback(async () => {
    try {
      setCargando(true);
      setErrorMsg(null);
      const data = await listarOrdenes();
      setOrdenes((data as unknown as OrdenItem[]) ?? []);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Error al cargar las órdenes.'
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarOrdenes();
  }, [cargarOrdenes]);

  function limpiarFiltros() {
    setBusqueda('');
    setEstadoFiltro('');
    setTipoSolicitudFiltro('');
    setFechaDesde('');
    setFechaHasta('');
  }

  async function handleVerResultado(orden: OrdenItem) {
    const primerArchivo = orden.resultados?.[0];
    if (!primerArchivo) return;
    try {
      setAbriendoId(orden.id);
      const url = await obtenerUrlResultado(primerArchivo.ruta_archivo);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err: unknown) {
      alert(
        err instanceof Error ? err.message : 'No se pudo abrir el resultado.'
      );
    } finally {
      setAbriendoId(null);
    }
  }

  const ordenesFiltradas = useMemo(() => {
    return ordenes.filter((orden) => {
      const tieneResultados = (orden.resultados?.length ?? 0) > 0;
      const estadoLower = (orden.estado ?? '').toLowerCase();
      const esResultado =
        tieneResultados ||
        estadoLower.includes('resultado') ||
        estadoLower.includes('entregado') ||
        estadoLower.includes('validado');

      if (pestana === 'resultados') {
        if (!esResultado) return false;
      } else {
        if (tieneResultados) return false;
      }

      if (estadoFiltro && (orden.estado ?? '') !== estadoFiltro) {
        return false;
      }

      if (
        tipoSolicitudFiltro &&
        (orden.tipo_solicitud ?? 'particular') !== tipoSolicitudFiltro
      ) {
        return false;
      }

      if (fechaDesde) {
        if (!orden.fecha_toma) return false;
        const diaOrden = orden.fecha_toma.slice(0, 10);
        if (diaOrden < fechaDesde) return false;
      }

      if (fechaHasta) {
        if (!orden.fecha_toma) return false;
        const diaOrden = orden.fecha_toma.slice(0, 10);
        if (diaOrden > fechaHasta) return false;
      }

      const q = busqueda.trim().toLowerCase();
      if (!q) return true;

      const codigo = (orden.codigo_orden ?? '').toLowerCase();
      const cedula = (orden.pacientes?.cedula ?? '').toLowerCase();
      const paciente = `${orden.pacientes?.nombres ?? ''} ${orden.pacientes?.apellidos ?? ''}`.toLowerCase();
      const medico = (orden.medico_solicitante ?? '').toLowerCase();
      const lab = (orden.laboratorios_externos?.nombre ?? '').toLowerCase();

      return (
        codigo.includes(q) ||
        cedula.includes(q) ||
        paciente.includes(q) ||
        medico.includes(q) ||
        lab.includes(q)
      );
    });
  }, [
    ordenes,
    pestana,
    estadoFiltro,
    tipoSolicitudFiltro,
    fechaDesde,
    fechaHasta,
    busqueda,
  ]);

  const gruposPorPaciente = useMemo(() => {
    const mapa = new Map<
      string,
      {
        clave: string;
        titulo: string;
        items: OrdenItem[];
      }
    >();

    for (const orden of ordenesFiltradas) {
      const cedula = orden.pacientes?.cedula ?? 'SIN-CI';
      const nombre = orden.pacientes
        ? `${orden.pacientes.apellidos} ${orden.pacientes.nombres}`.toUpperCase()
        : 'PACIENTE NO REGISTRADO';
      const clave = `${cedula}-${nombre}`;

      if (!mapa.has(clave)) {
        mapa.set(clave, {
          clave,
          titulo: `${nombre} (${cedula})`,
          items: [],
        });
      }
      mapa.get(clave)!.items.push(orden);
    }

    return Array.from(mapa.values());
  }, [ordenesFiltradas]);

  function renderEtiquetaMedico(orden: OrdenItem) {
    if (orden.tipo_solicitud === 'orden_medica' && orden.medico_solicitante) {
      return orden.medico_solicitante.toUpperCase();
    }
    return 'PARTICULAR';
  }

  return (
    <div className="space-y-5 p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Órdenes y Resultados
          </h1>
          <p className="text-sm text-slate-600">
            Consulta de resultados, pedidos a laboratorio, filtros y seguimiento SLA.
          </p>
        </div>

        <button
          type="button"
          onClick={cargarOrdenes}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPestana('resultados')}
            className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
              pestana === 'resultados'
                ? 'bg-sky-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Resultados recibidos
          </button>
          <button
            type="button"
            onClick={() => setPestana('pedidos')}
            className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
              pestana === 'pedidos'
                ? 'bg-sky-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Pedidos para laboratorio
          </button>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={() => setVistaAgrupada('orden')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium ${
              vistaAgrupada === 'orden'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <ListOrdered className="h-3.5 w-3.5" />
            Orden
          </button>
          <button
            type="button"
            onClick={() => setVistaAgrupada('paciente')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium ${
              vistaAgrupada === 'paciente'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Paciente
          </button>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={estadoFiltro}
            onChange={(e) => setEstadoFiltro(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-sky-600 focus:outline-none"
          >
            <option value="">Estado...</option>
            <option value="Tomada">Tomada</option>
            <option value="En proceso">En proceso</option>
            <option value="Enviada a lab externo">Enviada a lab externo</option>
            <option value="Resultado disponible">Resultado disponible</option>
            <option value="Entregado">Entregado</option>
          </select>

          <select
            value={tipoSolicitudFiltro}
            onChange={(e) => setTipoSolicitudFiltro(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-sky-600 focus:outline-none"
          >
            <option value="">Tipo de solicitud...</option>
            <option value="particular">Particular</option>
            <option value="orden_medica">Orden médica</option>
          </select>

          <input
            type="date"
            value={fechaDesde}
            onChange={(e) => setFechaDesde(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-sky-600 focus:outline-none"
          />

          <input
            type="date"
            value={fechaHasta}
            onChange={(e) => setFechaHasta(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-sky-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Nro. Orden, Nombre, Identificación, Médico o Laboratorio..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={limpiarFiltros}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpiar filtros
            </button>
            <button
              type="button"
              onClick={cargarOrdenes}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-medium text-white hover:bg-sky-800"
            >
              <Search className="h-3.5 w-3.5" />
              Buscar
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {vistaAgrupada === 'orden' ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Orden No.</th>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Paciente</th>
                <th className="px-4 py-3">Médico / Tipo</th>
                <th className="px-4 py-3">Lab / Exámenes</th>
                <th className="px-4 py-3">Estado / Archivos</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {cargando ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Cargando órdenes...
                  </td>
                </tr>
              ) : ordenesFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No se encontraron órdenes con los criterios seleccionados.
                  </td>
                </tr>
              ) : (
                ordenesFiltradas.map((orden) => {
                  const totalArchivos = orden.resultados?.length ?? 0;
                  return (
                    <tr key={orden.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {orden.codigo_orden}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {orden.fecha_toma
                          ? new Date(orden.fecha_toma).toLocaleString()
                          : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-medium text-sky-800">
                          {orden.pacientes?.cedula ?? '—'}
                        </div>
                        <div className="font-medium text-slate-900">
                          {orden.pacientes
                            ? `${orden.pacientes.apellidos} ${orden.pacientes.nombres}`.toUpperCase()
                            : 'SIN PACIENTE'}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-700">
                        {renderEtiquetaMedico(orden)}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-medium text-slate-800">
                          {orden.laboratorios_externos?.nombre ?? 'Interno'}
                        </div>
                        <div className="text-slate-500">
                          {orden.examenes_solicitados}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <span className="inline-flex w-fit rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                            {orden.estado ?? 'Tomada'}
                          </span>
                          <span className="text-xs text-slate-500">
                            Archivos: {totalArchivos}
                          </span>
                          <SlaBadge
                            fechaLimiteSla={orden.fecha_limite_sla}
                            estado={orden.estado}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {orden.token_acceso_qr && (
                            <button
                              type="button"
                              onClick={() => setOrdenQrModal(orden)}
                              title="Ver código QR de consulta"
                              className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-medium text-sky-900 hover:bg-sky-100"
                            >
                              <QrCode className="h-3.5 w-3.5 text-cyan-700" />
                              QR
                            </button>
                          )}
                          {totalArchivos > 0 && (
                            <button
                              type="button"
                              onClick={() => handleVerResultado(orden)}
                              disabled={abriendoId === orden.id}
                              title="Ver / Imprimir resultado"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              {abriendoId === orden.id ? '...' : 'Resultado'}
                            </button>
                          )}
                          <Link
                            href={`/dashboard/ordenes/${orden.id}`}
                            title="Gestionar orden y cargar resultados"
                            className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Detalle
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-4">
          {cargando ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Cargando órdenes por paciente...
            </div>
          ) : gruposPorPaciente.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No se encontraron órdenes con los criterios seleccionados.
            </div>
          ) : (
            gruposPorPaciente.map((grupo) => (
              <div
                key={grupo.clave}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="flex items-center justify-between bg-slate-100 px-4 py-2.5 text-xs font-bold uppercase text-slate-800">
                  <span>{grupo.titulo}</span>
                  <span>
                    {grupo.items.length}{' '}
                    {grupo.items.length === 1 ? 'orden' : 'órdenes'}
                  </span>
                </div>

                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5">Orden No.</th>
                      <th className="px-4 py-2.5">Fecha</th>
                      <th className="px-4 py-2.5">Médico / Tipo</th>
                      <th className="px-4 py-2.5">Laboratorio</th>
                      <th className="px-4 py-2.5">Estado</th>
                      <th className="px-4 py-2.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {grupo.items.map((orden) => (
                      <tr key={orden.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-medium text-slate-900">
                          {orden.codigo_orden}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600">
                          {orden.fecha_toma
                            ? new Date(orden.fecha_toma).toLocaleString()
                            : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-xs">
                          {renderEtiquetaMedico(orden)}
                        </td>
                        <td className="px-4 py-2.5 text-xs">
                          {orden.laboratorios_externos?.nombre ?? 'Interno'}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="inline-flex rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                            {orden.estado ?? 'Tomada'}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {orden.token_acceso_qr && (
                              <button
                                type="button"
                                onClick={() => setOrdenQrModal(orden)}
                                title="Ver código QR de consulta"
                                className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-900 hover:bg-sky-100"
                              >
                                <QrCode className="h-3.5 w-3.5 text-cyan-700" />
                                QR
                              </button>
                            )}
                            {(orden.resultados?.length ?? 0) > 0 && (
                              <button
                                type="button"
                                onClick={() => handleVerResultado(orden)}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50"
                              >
                                <FileText className="h-3.5 w-3.5" />
                                Ver
                              </button>
                            )}
                            <Link
                              href={`/dashboard/ordenes/${orden.id}`}
                              className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Detalle
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))
          )}
        </div>
      )}

      {ordenQrModal && ordenQrModal.token_acceso_qr && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setOrdenQrModal(null)}
        >
          <div
            className="w-full max-w-xs space-y-3 rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <OrdenQrCard
              codigoOrden={ordenQrModal.codigo_orden}
              tokenAccesoQr={ordenQrModal.token_acceso_qr}
            />
            <button
              type="button"
              onClick={() => setOrdenQrModal(null)}
              className="w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}