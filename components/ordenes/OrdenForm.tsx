'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { registrarBitacora } from '@/services/bitacora.service';
import { FilePlus2, CheckCircle2, AlertCircle } from 'lucide-react';

export type TipoSolicitud = 'orden_medica' | 'particular';

interface PacienteOption {
  id: string;
  nombres: string;
  apellidos: string;
  cedula: string;
}

interface LaboratorioOption {
  id: string;
  nombre: string;
}

interface OrdenFormProps {
  onOrdenCreada?: () => void;
}

function generarTokenAcceso(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

export default function OrdenForm({ onOrdenCreada }: OrdenFormProps) {
  const [pacientes, setPacientes] = useState<PacienteOption[]>([]);
  const [laboratorios, setLaboratorios] = useState<LaboratorioOption[]>([]);

  const [pacienteId, setPacienteId] = useState('');
  const [laboratorioId, setLaboratorioId] = useState('');
  const [codigoOrden, setCodigoOrden] = useState('');
  const [tipoExamen, setTipoExamen] = useState('');
  const [tipoSolicitud, setTipoSolicitud] = useState<TipoSolicitud>('particular');
  const [medicoSolicitante, setMedicoSolicitante] = useState('');
  const [observaciones, setObservaciones] = useState('');

  const [guardando, setGuardando] = useState(false);
  const [mensajeOk, setMensajeOk] = useState<string | null>(null);
  const [mensajeError, setMensajeError] = useState<string | null>(null);

  useEffect(() => {
    async function cargarCatalogos() {
      const [{ data: pacData }, { data: labData }] = await Promise.all([
        supabase
          .from('pacientes')
          .select('id, nombres, apellidos, cedula')
          .order('apellidos', { ascending: true }),
        supabase
          .from('laboratorios_externos')
          .select('id, nombre')
          .order('nombre', { ascending: true }),
      ]);

      if (pacData) setPacientes(pacData);
      if (labData) setLaboratorios(labData);
    }

    cargarCatalogos();
  }, []);

  function handleCambiarTipoSolicitud(nuevoTipo: TipoSolicitud) {
    setTipoSolicitud(nuevoTipo);
    if (nuevoTipo === 'particular') {
      setMedicoSolicitante('');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMensajeOk(null);
    setMensajeError(null);

    if (!pacienteId) {
      setMensajeError('Selecciona un paciente.');
      return;
    }

    if (!codigoOrden.trim() || !tipoExamen.trim()) {
      setMensajeError('Completa el código de orden y el tipo de examen.');
      return;
    }

    if (tipoSolicitud === 'orden_medica' && !medicoSolicitante.trim()) {
      setMensajeError(
        'Ingresa el nombre del médico solicitante cuando la solicitud tiene orden médica.'
      );
      return;
    }

    try {
      setGuardando(true);

      const token = generarTokenAcceso();

      const payload = {
        paciente_id: pacienteId,
        laboratorio_externo_id: laboratorioId || null,
        codigo_orden: codigoOrden.trim(),
        tipo_examen: tipoExamen.trim(),
        tipo_solicitud: tipoSolicitud,
        medico_solicitante:
          tipoSolicitud === 'orden_medica' ? medicoSolicitante.trim() : null,
        observaciones: observaciones.trim() || null,
        estado: 'toma_muestra',
        token_acceso_qr: token,
      };

      const { error } = await supabase.from('ordenes_muestras').insert(payload);

      if (error) {
        setMensajeError(`No se pudo registrar la orden: ${error.message}`);
        return;
      }

      const { data: userData } = await supabase.auth.getUser();
      await registrarBitacora({
        usuario_identificador: userData.user?.email ?? 'personal_laboratorio',
        rol_usuario: 'personal_laboratorio',
        accion: `Creó orden ${payload.codigo_orden} (${
          tipoSolicitud === 'orden_medica'
            ? `Orden médica: ${payload.medico_solicitante}`
            : 'Particular'
        })`,
      });

      setMensajeOk(`Orden ${payload.codigo_orden} registrada correctamente.`);
      setCodigoOrden('');
      setTipoExamen('');
      setMedicoSolicitante('');
      setObservaciones('');
      setTipoSolicitud('particular');

      if (onOrdenCreada) {
        onOrdenCreada();
      }
    } catch (err: unknown) {
      setMensajeError(
        err instanceof Error ? err.message : 'Error inesperado al guardar la orden.'
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
        <FilePlus2 className="h-5 w-5 text-emerald-700" />
        <h2 className="text-base font-semibold text-slate-900">
          Nueva solicitud de examen
        </h2>
      </div>

      {mensajeError && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{mensajeError}</span>
        </div>
      )}

      {mensajeOk && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{mensajeOk}</span>
        </div>
      )}

      {/* Tipo de solicitud: Con orden médica o Particular */}
      <div>
        <span className="mb-2 block text-xs font-medium text-slate-700">
          Tipo de solicitud <span className="text-red-600">*</span>
        </span>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label
            className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-3 text-sm transition ${
              tipoSolicitud === 'particular'
                ? 'border-emerald-600 bg-emerald-50/60 font-medium text-emerald-950'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <input
              type="radio"
              name="tipoSolicitud"
              value="particular"
              checked={tipoSolicitud === 'particular'}
              onChange={() => handleCambiarTipoSolicitud('particular')}
              className="h-4 w-4 accent-emerald-700"
            />
            <span>Paciente particular</span>
          </label>

          <label
            className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-3 text-sm transition ${
              tipoSolicitud === 'orden_medica'
                ? 'border-emerald-600 bg-emerald-50/60 font-medium text-emerald-950'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <input
              type="radio"
              name="tipoSolicitud"
              value="orden_medica"
              checked={tipoSolicitud === 'orden_medica'}
              onChange={() => handleCambiarTipoSolicitud('orden_medica')}
              className="h-4 w-4 accent-emerald-700"
            />
            <span>Con orden médica</span>
          </label>
        </div>
      </div>

      {/* Campo condicional: Médico solicitante */}
      {tipoSolicitud === 'orden_medica' && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3.5">
          <label
            htmlFor="medico-solicitante"
            className="mb-1 block text-xs font-medium text-slate-800"
          >
            Médico solicitante <span className="text-red-600">*</span>
          </label>
          <input
            id="medico-solicitante"
            type="text"
            value={medicoSolicitante}
            onChange={(e) => setMedicoSolicitante(e.target.value)}
            placeholder="Ej. Dr. Carlos Mendoza / Centro de Salud"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="paciente-orden"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Paciente <span className="text-red-600">*</span>
          </label>
          <select
            id="paciente-orden"
            value={pacienteId}
            onChange={(e) => setPacienteId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
          >
            <option value="">Selecciona un paciente...</option>
            {pacientes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.apellidos} {p.nombres} ({p.cedula})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="lab-orden"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Laboratorio externo (opcional)
          </label>
          <select
            id="lab-orden"
            value={laboratorioId}
            onChange={(e) => setLaboratorioId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
          >
            <option value="">Procesamiento interno / Ninguno</option>
            {laboratorios.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="codigo-orden"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Código de orden <span className="text-red-600">*</span>
          </label>
          <input
            id="codigo-orden"
            type="text"
            value={codigoOrden}
            onChange={(e) => setCodigoOrden(e.target.value)}
            placeholder="Ej. ORD-2026-015"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="tipo-examen"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Tipo de examen <span className="text-red-600">*</span>
          </label>
          <input
            id="tipo-examen"
            type="text"
            value={tipoExamen}
            onChange={(e) => setTipoExamen(e.target.value)}
            placeholder="Ej. Biometría hemática, Perfil lipídico"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="obs-orden"
          className="mb-1 block text-xs font-medium text-slate-700"
        >
          Observaciones (opcional)
        </label>
        <textarea
          id="obs-orden"
          rows={2}
          value={observaciones}
          onChange={(e) => setObservaciones(e.target.value)}
          placeholder="Indicaciones clínicas o notas de la muestra..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
        />
      </div>

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={guardando}
          className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          {guardando ? 'Guardando...' : 'Registrar solicitud'}
        </button>
      </div>
    </form>
  );
}