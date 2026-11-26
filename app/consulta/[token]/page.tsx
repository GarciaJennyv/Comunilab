'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { obtenerUrlResultado } from '@/services/resultados.service';
import { registrarBitacora } from '@/services/bitacora.service';
import { SlaBadge } from '@/components/ui/SlaBadge';
import { FileText, Download, FlaskConical, AlertCircle } from 'lucide-react';

interface ResultadoPublico {
  id: string;
  orden_id: string;
  ruta_archivo: string;
  nombre_archivo: string;
  observaciones: string | null;
  fecha_carga: string | null;
}

interface OrdenPublica {
  id: string;
  codigo_orden: string;
  tipo_muestra: string;
  examenes_solicitados: string;
  estado: string | null;
  fecha_toma: string | null;
  fecha_limite_sla: string | null;
  token_acceso_qr: string | null;
  pacientes: {
    nombres: string;
    apellidos: string;
  } | null;
  laboratorios_externos: {
    nombre: string;
  } | null;
  resultados: ResultadoPublico[];
}

export default function ConsultaTokenPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token;

  const [orden, setOrden] = useState<OrdenPublica | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [descargandoId, setDescargandoId] = useState<string | null>(null);

  useEffect(() => {
    async function buscarPorToken() {
      if (!token) return;
      try {
        setCargando(true);
        setErrorMsg(null);

        const { data, error } = await supabase
          .from('ordenes_muestras')
          .select(`
            id,
            codigo_orden,
            tipo_muestra,
            examenes_solicitados,
            estado,
            fecha_toma,
            fecha_limite_sla,
            token_acceso_qr,
            pacientes (nombres, apellidos),
            laboratorios_externos (nombre),
            resultados (
              id,
              orden_id,
              ruta_archivo,
              nombre_archivo,
              observaciones,
              fecha_carga
            )
          `)
          .eq('token_acceso_qr', token)
          .single();

        if (error || !data) {
          setErrorMsg(
            'No se encontró ninguna orden asociada a este código o enlace de consulta.'
          );
          setOrden(null);
          return;
        }

        const ordenEncontrada = data as unknown as OrdenPublica;
        setOrden(ordenEncontrada);

        await registrarBitacora({
          orden_id: ordenEncontrada.id,
          rol_usuario: 'consulta_token',
          accion: `Consulta pública de orden ${ordenEncontrada.codigo_orden} mediante token`,
        });
      } catch (err: unknown) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Ocurrió un error al consultar la orden.'
        );
      } finally {
        setCargando(false);
      }
    }

    buscarPorToken();
  }, [token]);

  async function handleDescargar(res: ResultadoPublico) {
    try {
      setDescargandoId(res.id);
      const url = await obtenerUrlResultado(res.ruta_archivo);
      if (orden) {
        await registrarBitacora({
          orden_id: orden.id,
          rol_usuario: 'consulta_token',
          accion: `Descarga de resultado "${res.nombre_archivo}" desde consulta pública`,
        });
      }
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err: unknown) {
      alert(
        err instanceof Error
          ? err.message
          : 'No se pudo abrir el archivo de resultado.'
      );
    } finally {
      setDescargandoId(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-900 text-white">
            <FlaskConical className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              ComuniLab — Consulta de Resultados
            </h1>
            <p className="text-xs text-slate-600">
              Trazabilidad de muestra y descarga segura de informes clínicos.
            </p>
          </div>
        </div>

        {cargando ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
            Consultando información de la orden...
          </div>
        ) : errorMsg || !orden ? (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">Enlace no válido o expirado</p>
              <p className="mt-1 text-xs">{errorMsg}</p>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-semibold uppercase text-slate-500">
                    Código de Orden
                  </span>
                  <h2 className="text-2xl font-bold text-slate-900">
                    {orden.codigo_orden}
                  </h2>
                </div>
                <SlaBadge
                  fechaLimiteSla={orden.fecha_limite_sla}
                  estado={orden.estado}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <span className="block text-xs text-slate-500">Paciente</span>
                  <span className="font-medium text-slate-900">
                    {orden.pacientes
                      ? `${orden.pacientes.nombres} ${orden.pacientes.apellidos}`
                      : 'Paciente'}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500">Estado actual</span>
                  <span className="font-medium text-slate-900">
                    {orden.estado ?? 'Pendiente'}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500">Tipo de muestra</span>
                  <span className="text-slate-800">{orden.tipo_muestra}</span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500">
                    Laboratorio asignado
                  </span>
                  <span className="text-slate-800">
                    {orden.laboratorios_externos?.nombre ?? 'Laboratorio interno'}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="block text-xs text-slate-500">
                    Exámenes solicitados
                  </span>
                  <span className="text-slate-800">
                    {orden.examenes_solicitados}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-base font-semibold text-slate-900">
                Documentos de resultados ({orden.resultados?.length ?? 0})
              </h3>

              {!orden.resultados || orden.resultados.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Los resultados aún no están disponibles para descarga.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {orden.resultados.map((res) => (
                    <li
                      key={res.id}
                      className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-3">
                        <FileText className="mt-0.5 h-5 w-5 text-slate-600" />
                        <div>
                          <p className="text-sm font-medium text-slate-900">
                            {res.nombre_archivo}
                          </p>
                          {res.observaciones && (
                            <p className="text-xs text-slate-600">
                              {res.observaciones}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDescargar(res)}
                        disabled={descargandoId === res.id}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {descargandoId === res.id ? 'Abriendo...' : 'Descargar PDF'}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}