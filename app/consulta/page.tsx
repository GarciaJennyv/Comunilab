'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase/client';
import {
  Dna,
  Check,
  XCircle,
  ArrowLeft,
  FileText,
  Download,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface LaboratorioItem {
  id: number;
  nombre: string;
}

interface ResultadoArchivo {
  id: string;
  nombre_archivo: string;
  ruta_archivo: string;
  fecha_carga: string | null;
}

interface OrdenConsulta {
  id: string;
  codigo_orden: string;
  tipo_muestra: string;
  examenes_solicitados: string;
  tipo_solicitud: string | null;
  medico_solicitante: string | null;
  estado: string | null;
  fecha_toma: string | null;
  token_acceso_qr: string | null;
  pacientes: {
    nombres: string;
    apellidos: string;
    cedula: string;
  } | null;
  laboratorios_externos: {
    id: number;
    nombre: string;
  } | null;
  resultados: ResultadoArchivo[];
}

export default function ConsultaPage() {
  const [laboratorios, setLaboratorios] = useState<LaboratorioItem[]>([]);
  const [unidadMedicaId, setUnidadMedicaId] = useState('');
  const [cedula, setCedula] = useState('');
  const [numeroOrden, setNumeroOrden] = useState('');
  const [verificado, setVerificado] = useState(false);

  const [confirmando, setConfirmando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orden, setOrden] = useState<OrdenConsulta | null>(null);
  const [descargandoId, setDescargandoId] = useState<string | null>(null);

  useEffect(() => {
    async function cargarUnidades() {
      try {
        const { data } = await supabase
          .from('laboratorios_externos')
          .select('id, nombre')
          .order('nombre', { ascending: true });
        if (data) {
          setLaboratorios(data as LaboratorioItem[]);
        }
      } catch (err) {
        console.error('Error cargando unidades médicas:', err);
      }
    }
    cargarUnidades();
  }, []);

  function handleNuevaConsulta() {
    setUnidadMedicaId('');
    setCedula('');
    setNumeroOrden('');
    setVerificado(false);
    setErrorMsg(null);
    setOrden(null);
  }

  async function handleConfirmar(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setOrden(null);

    if (!unidadMedicaId || !cedula.trim() || !numeroOrden.trim()) {
      setErrorMsg('Completa todos los campos obligatorios marcados con (*).');
      return;
    }

    if (!verificado) {
      setErrorMsg('Marca la casilla de verificación antes de confirmar.');
      return;
    }

    try {
      setConfirmando(true);

      const { data, error } = await supabase
        .from('ordenes_muestras')
        .select(`
          id,
          codigo_orden,
          tipo_muestra,
          examenes_solicitados,
          tipo_solicitud,
          medico_solicitante,
          estado,
          fecha_toma,
          token_acceso_qr,
          pacientes!inner (
            nombres,
            apellidos,
            cedula
          ),
          laboratorios_externos!inner (
            id,
            nombre
          ),
          resultados (
            id,
            nombre_archivo,
            ruta_archivo,
            fecha_carga
          )
        `)
        .eq('codigo_orden', numeroOrden.trim())
        .eq('laboratorio_externo_id', Number(unidadMedicaId))
        .eq('pacientes.cedula', cedula.trim())
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        setErrorMsg(
          'No se encontraron resultados con la unidad médica, cédula y número de orden ingresados.'
        );
        return;
      }

      setOrden(data as unknown as OrdenConsulta);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al consultar los resultados.'
      );
    } finally {
      setConfirmando(false);
    }
  }

  async function handleAbrirArchivo(archivo: ResultadoArchivo) {
    try {
      setDescargandoId(archivo.id);
      const { data, error } = await supabase.storage
        .from('resultados-clinicos')
        .createSignedUrl(archivo.ruta_archivo, 60 * 10);

      if (error) throw error;
      if (data?.signedUrl) {
        window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err: unknown) {
      alert(
        err instanceof Error
          ? err.message
          : 'No se pudo abrir el documento de resultado.'
      );
    } finally {
      setDescargandoId(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-200 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-3xl">
        <div className="mb-4 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-sky-900 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a inicio
          </Link>

          {orden?.token_acceso_qr && (
            <Link
              href={`/consulta/${orden.token_acceso_qr}`}
              className="text-xs font-semibold text-sky-800 underline hover:text-sky-950"
            >
              Abrir vista directa por token
            </Link>
          )}
        </div>

        <div className="rounded-xl border border-slate-300 bg-white p-6 shadow-md sm:px-12 sm:py-9">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-200 bg-sky-50 text-sky-900">
              <Dna className="h-8 w-8 text-cyan-700" />
            </div>
            <h1 className="mt-2 text-xl font-extrabold tracking-tight text-sky-950">
              ComuniLab
            </h1>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
              Consulta de Resultados de Laboratorio
            </p>
          </div>

          <div className="mb-5 text-xs text-slate-800 sm:text-sm">
            <p className="font-semibold">
              Para acceder a los resultados de sus exámenes de laboratorio usted debe:
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-6 text-xs text-slate-700 sm:text-sm">
              <li>
                Seleccionar la unidad médica / laboratorio en donde se realiza el
                procesamiento de la muestra
              </li>
              <li>Digitar su número de cédula</li>
              <li>Digitar su número de orden</li>
              <li>Presionar el botón &ldquo;Confirmar&rdquo;</li>
            </ul>
            <p className="mt-4 text-xs text-slate-600">
              Todos los campos marcados con asterisco (*) son obligatorios.
            </p>
          </div>

          <form onSubmit={handleConfirmar} className="space-y-5">
            <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12 sm:gap-4">
              <label
                htmlFor="unidad-medica"
                className="text-sm font-medium text-slate-800 sm:col-span-4"
              >
                Unidad médica *
              </label>
              <div className="sm:col-span-8">
                <select
                  id="unidad-medica"
                  value={unidadMedicaId}
                  onChange={(e) => setUnidadMedicaId(e.target.value)}
                  className="w-full border-b border-slate-300 bg-transparent py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                >
                  <option value="">Seleccione una unidad médica / lab...</option>
                  {laboratorios.map((lab) => (
                    <option key={lab.id} value={lab.id}>
                      {lab.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12 sm:gap-4">
              <label
                htmlFor="cedula-paciente"
                className="text-sm font-medium text-slate-800 sm:col-span-4"
              >
                Cédula *
              </label>
              <div className="sm:col-span-8">
                <input
                  id="cedula-paciente"
                  type="text"
                  value={cedula}
                  onChange={(e) => setCedula(e.target.value)}
                  placeholder="Ej. 1723456789"
                  className="w-full border-b border-slate-300 bg-transparent py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12 sm:gap-4">
              <label
                htmlFor="numero-orden"
                className="text-sm font-medium text-slate-800 sm:col-span-4"
              >
                Orden *
              </label>
              <div className="sm:col-span-8">
                <input
                  id="numero-orden"
                  type="text"
                  value={numeroOrden}
                  onChange={(e) => setNumeroOrden(e.target.value)}
                  placeholder="Ej. ORD-001"
                  className="w-full border-b border-slate-300 bg-transparent py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
              <button
                type="submit"
                disabled={confirmando}
                className="inline-flex min-w-[160px] items-center justify-center gap-2 rounded bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                {confirmando ? 'Consultando...' : 'Confirmar'}
              </button>

              <button
                type="button"
                onClick={handleNuevaConsulta}
                className="inline-flex min-w-[160px] items-center justify-center gap-2 rounded bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
              >
                <XCircle className="h-4 w-4" />
                Nueva Consulta
              </button>
            </div>

            <div className="flex justify-center pt-3">
              <label className="flex cursor-pointer items-center gap-3 rounded border border-slate-300 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={verificado}
                  onChange={(e) => setVerificado(e.target.checked)}
                  className="h-5 w-5 rounded border-slate-400 text-sky-600 focus:ring-sky-500"
                />
                <span>No soy un robot / Confirmo consulta de paciente</span>
              </label>
            </div>
          </form>

          {errorMsg && (
            <div className="mt-6 flex items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 sm:text-sm">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {orden && (
            <div className="mt-7 rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <span className="text-xs font-semibold uppercase text-sky-700">
                    Orden Nro. {orden.codigo_orden}
                  </span>
                  <h2 className="text-base font-bold text-slate-900">
                    {orden.pacientes
                      ? `${orden.pacientes.nombres} ${orden.pacientes.apellidos}`
                      : 'Paciente'}
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {orden.estado ?? 'En proceso'}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-700 sm:grid-cols-2">
                <p>
                  <span className="font-semibold">Unidad / Lab:</span>{' '}
                  {orden.laboratorios_externos?.nombre ?? '—'}
                </p>
                <p>
                  <span className="font-semibold">Cédula:</span>{' '}
                  {orden.pacientes?.cedula ?? '—'}
                </p>
                <p className="sm:col-span-2">
                  <span className="font-semibold">Exámenes:</span>{' '}
                  {orden.examenes_solicitados}
                </p>
              </div>

              <div className="mt-4">
                <h3 className="mb-2 text-xs font-bold uppercase text-slate-700">
                  Resultados disponibles
                </h3>

                {!orden.resultados || orden.resultados.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    <Clock className="h-4 w-4 shrink-0" />
                    <span>
                      Sus exámenes aún no tienen archivos de resultado cargados.
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {orden.resultados.map((res) => (
                      <div
                        key={res.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <FileText className="h-4 w-4 text-sky-700" />
                          <span className="text-xs font-semibold text-slate-900 sm:text-sm">
                            {res.nombre_archivo}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAbrirArchivo(res)}
                          disabled={descargandoId === res.id}
                          className="inline-flex items-center gap-1.5 rounded bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
                        >
                          <Download className="h-3.5 w-3.5" />
                          {descargandoId === res.id
                            ? 'Abriendo...'
                            : 'Ver / Descargar'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}