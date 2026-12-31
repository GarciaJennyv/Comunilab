'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { obtenerOrdenPorId, actualizarEstadoOrden } from '@/services/ordenes.service';
import { obtenerUrlResultado } from '@/services/resultados.service';
import { SlaBadge } from '@/components/ui/SlaBadge';
import { SubirResultadoModal } from '@/components/resultados/SubirResultadoModal';
import OrdenQrCard from '@/components/ordenes/OrdenQrCard';
import { ArrowLeft, FileText, Download, Upload, Printer } from 'lucide-react';

interface ResultadoItem {
  id: string;
  orden_id: string;
  ruta_archivo: string;
  nombre_archivo: string;
  observaciones: string | null;
  fecha_carga: string | null;
}

interface OrdenDetalle {
  id: string;
  codigo_orden: string;
  tipo_muestra: string;
  examenes_solicitados: string;
  tipo_solicitud?: 'orden_medica' | 'particular' | string | null;
  medico_solicitante?: string | null;
  estado: string | null;
  fecha_toma: string | null;
  fecha_limite_sla: string | null;
  token_acceso_qr: string | null;
  pacientes: {
    cedula: string;
    nombres: string;
    apellidos: string;
    telefono: string | null;
    correo: string | null;
  } | null;
  laboratorios_externos: {
    nombre: string;
    tiempo_sla_horas: number;
  } | null;
  resultados: ResultadoItem[];
}

export default function OrdenDetallePage() {
  const params = useParams<{ id: string }>();
  const ordenId = params?.id;

  const [orden, setOrden] = useState<OrdenDetalle | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [descargandoId, setDescargandoId] = useState<string | null>(null);

  const cargarDetalle = useCallback(async () => {
    if (!ordenId) return;
    try {
      setCargando(true);
      setErrorMsg(null);
      const data = await obtenerOrdenPorId(ordenId);
      setOrden(data as unknown as OrdenDetalle);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Error al cargar el detalle de la orden.'
      );
    } finally {
      setCargando(false);
    }
  }, [ordenId]);

  useEffect(() => {
    cargarDetalle();
  }, [cargarDetalle]);

  async function handleDescargar(resultado: ResultadoItem) {
    try {
      setDescargandoId(resultado.id);
      const url = await obtenerUrlResultado(resultado.ruta_archivo);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err: unknown) {
      alert(
        err instanceof Error ? err.message : 'No se pudo generar el enlace del archivo.'
      );
    } finally {
      setDescargandoId(null);
    }
  }

  async function handleCambioEstado(nuevoEstado: string) {
    if (!orden) return;
    try {
      await actualizarEstadoOrden(orden.id, nuevoEstado);
      await cargarDetalle();
    } catch (err: unknown) {
      alert(
        err instanceof Error ? err.message : 'Error al actualizar el estado.'
      );
    }
  }

  if (cargando) {
    return <div className="p-6 text-sm text-slate-500">Cargando orden...</div>;
  }

  if (errorMsg || !orden) {
    return (
      <div className="space-y-4 p-6">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {errorMsg ?? 'Orden no encontrada.'}
        </div>
        <Link
          href="/dashboard/ordenes"
          className="inline-flex items-center gap-1 text-sm font-medium text-slate-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a órdenes
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 print:space-y-4 print:p-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/dashboard/ordenes"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 print:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a órdenes
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">
              Orden {orden.codigo_orden}
            </h1>
            <SlaBadge
              fechaLimiteSla={orden.fecha_limite_sla}
              estado={orden.estado}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <select
            value={orden.estado ?? 'Pendiente'}
            onChange={(e) => handleCambioEstado(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
          >
            <option value="Pendiente">Pendiente</option>
            <option value="En proceso">En proceso</option>
            <option value="Enviada a lab externo">Enviada a lab externo</option>
            <option value="Resultado disponible">Resultado disponible</option>
            <option value="Entregado">Entregado</option>
          </select>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Imprimir
          </button>

          <button
            type="button"
            onClick={() => setModalAbierto(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            <Upload className="h-4 w-4" />
            Subir resultado
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 print:grid-cols-2 print:gap-4">
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm print:shadow-none">
          <h2 className="text-sm font-semibold uppercase text-slate-500">
            Datos del Paciente
          </h2>
          <p className="text-base font-semibold text-slate-900">
            {orden.pacientes
              ? `${orden.pacientes.nombres} ${orden.pacientes.apellidos}`
              : 'No registrado'}
          </p>
          <p className="text-sm text-slate-600">
            Cédula: {orden.pacientes?.cedula ?? '—'}
          </p>
          <p className="text-sm text-slate-600">
            Teléfono: {orden.pacientes?.telefono ?? '—'} | Correo:{' '}
            {orden.pacientes?.correo ?? '—'}
          </p>
        </div>

        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm print:shadow-none">
          <h2 className="text-sm font-semibold uppercase text-slate-500">
            Muestra y Laboratorio
          </h2>
          <p className="text-sm text-slate-700">
            <strong>Tipo de solicitud:</strong>{' '}
            {orden.tipo_solicitud === 'orden_medica' ? 'Orden médica' : 'Particular'}
          </p>
          {orden.tipo_solicitud === 'orden_medica' && orden.medico_solicitante && (
            <p className="text-sm text-slate-700">
              <strong>Médico solicitante:</strong> {orden.medico_solicitante}
            </p>
          )}
          <p className="text-sm text-slate-700">
            <strong>Tipo de muestra:</strong> {orden.tipo_muestra}
          </p>
          <p className="text-sm text-slate-700">
            <strong>Exámenes:</strong> {orden.examenes_solicitados}
          </p>
          <p className="text-sm text-slate-700">
            <strong>Laboratorio externo:</strong>{' '}
            {orden.laboratorios_externos?.nombre ?? 'Interno / No asignado'}
          </p>
          {orden.token_acceso_qr && (
            <p className="text-xs text-slate-500">
              Ruta consulta QR: <code>/consulta/{orden.token_acceso_qr}</code>
            </p>
          )}
        </div>
      </div>

      {/* Tarjeta con código QR para el paciente (visible en pantalla y al imprimir) */}
      {orden.token_acceso_qr && (
        <div className="flex justify-center md:justify-start">
          <OrdenQrCard
            codigoOrden={orden.codigo_orden}
            tokenAccesoQr={orden.token_acceso_qr}
          />
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm print:shadow-none">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          Resultados cargados ({orden.resultados?.length ?? 0})
        </h2>

        {!orden.resultados || orden.resultados.length === 0 ? (
          <p className="text-sm text-slate-500">
            Aún no se han cargado archivos de resultados para esta orden.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {orden.resultados.map((res) => (
              <li
                key={res.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <FileText className="mt-0.5 h-5 w-5 text-slate-500" />
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {res.nombre_archivo}
                    </p>
                    {res.observaciones && (
                      <p className="text-xs text-slate-600">{res.observaciones}</p>
                    )}
                    {res.fecha_carga && (
                      <p className="text-xs text-slate-400">
                        Cargado: {new Date(res.fecha_carga).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDescargar(res)}
                  disabled={descargandoId === res.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 print:hidden"
                >
                  <Download className="h-3.5 w-3.5" />
                  {descargandoId === res.id ? 'Abriendo...' : 'Ver / Descargar'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <SubirResultadoModal
        ordenId={orden.id}
        codigoOrden={orden.codigo_orden}
        abierto={modalAbierto}
        onCerrar={() => setModalAbierto(false)}
        onResultadoSubido={cargarDetalle}
      />
    </div>
  );
}