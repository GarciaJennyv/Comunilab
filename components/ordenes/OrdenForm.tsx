'use client';

import React, { useEffect, useState } from 'react';
import { listarPacientes } from '@/services/pacientes.service';
import { listarLaboratoriosExternos } from '@/services/laboratorios.service';
import { crearOrden } from '@/services/ordenes.service';
import { registrarBitacora } from '@/services/bitacora.service';
import { PlusCircle, CheckCircle2 } from 'lucide-react';

interface PacienteOption {
  id: string;
  cedula: string;
  nombres: string;
  apellidos: string;
}

interface LaboratorioOption {
  id: string;
  nombre: string;
  tiempo_sla_horas: number;
}

interface OrdenFormProps {
  onOrdenCreada?: () => void;
}

export function OrdenForm({ onOrdenCreada }: OrdenFormProps) {
  const [pacientes, setPacientes] = useState<PacienteOption[]>([]);
  const [laboratorios, setLaboratorios] = useState<LaboratorioOption[]>([]);
  const [cargandoCatalogos, setCargandoCatalogos] = useState(true);

  const [codigoOrden, setCodigoOrden] = useState('');
  const [pacienteId, setPacienteId] = useState('');
  const [laboratorioId, setLaboratorioId] = useState('');
  const [tipoMuestra, setTipoMuestra] = useState('');
  const [examenesSolicitados, setExamenesSolicitados] = useState('');
  const [estado, setEstado] = useState('Pendiente');

  const [guardando, setGuardando] = useState(false);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function cargarCatalogos() {
      try {
        setCargandoCatalogos(true);
        const [dataPacientes, dataLabs] = await Promise.all([
          listarPacientes(),
          listarLaboratoriosExternos(),
        ]);
        setPacientes((dataPacientes as PacienteOption[]) ?? []);
        setLaboratorios((dataLabs as LaboratorioOption[]) ?? []);
      } catch (err: unknown) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'No se pudieron cargar pacientes o laboratorios.'
        );
      } finally {
        setCargandoCatalogos(false);
      }
    }

    cargarCatalogos();
  }, []);

  function generarCodigoSugerido() {
    const sufijo = Math.floor(1000 + Math.random() * 9000);
    setCodigoOrden(`ORD-${sufijo}`);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMensajeExito(null);
    setErrorMsg(null);

    if (!codigoOrden.trim() || !pacienteId || !tipoMuestra.trim() || !examenesSolicitados.trim()) {
      setErrorMsg('Completa el código de orden, el paciente, el tipo de muestra y los exámenes.');
      return;
    }

    try {
      setGuardando(true);

      const ahora = new Date();
      const labSeleccionado = laboratorios.find((l) => l.id === laboratorioId);
      const horasSla = labSeleccionado?.tiempo_sla_horas ?? 24;
      const fechaLimiteSla = new Date(
        ahora.getTime() + horasSla * 60 * 60 * 1000
      ).toISOString();

      const tokenAccesoQr =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

      const ordenCreada = await crearOrden({
        codigo_orden: codigoOrden.trim(),
        paciente_id: pacienteId,
        laboratorio_externo_id: laboratorioId || undefined,
        tipo_muestra: tipoMuestra.trim(),
        examenes_solicitados: examenesSolicitados.trim(),
        estado,
        fecha_toma: ahora.toISOString(),
        fecha_limite_sla: fechaLimiteSla,
        token_acceso_qr: tokenAccesoQr,
      });

      await registrarBitacora({
        orden_id: ordenCreada.id,
        accion: `Creación de orden ${ordenCreada.codigo_orden} (${tipoMuestra.trim()})`,
      });

      setCodigoOrden('');
      setTipoMuestra('');
      setExamenesSolicitados('');
      setEstado('Pendiente');
      setMensajeExito(`Orden ${ordenCreada.codigo_orden} registrada correctamente.`);

      if (onOrdenCreada) {
        onOrdenCreada();
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Error al registrar la orden.'
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Nueva Orden de Muestra</h2>
        <button
          type="button"
          onClick={generarCodigoSugerido}
          className="text-xs font-medium text-sky-700 hover:underline"
        >
          Generar código
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {mensajeExito && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{mensajeExito}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Código de orden *
          </label>
          <input
            type="text"
            value={codigoOrden}
            onChange={(e) => setCodigoOrden(e.target.value)}
            placeholder="Ej. ORD-1024"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Estado inicial
          </label>
          <select
            value={estado}
            onChange={(e) => setEstado(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
          >
            <option value="Pendiente">Pendiente</option>
            <option value="En proceso">En proceso</option>
            <option value="Enviada a lab externo">Enviada a lab externo</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Paciente *
          </label>
          <select
            value={pacienteId}
            onChange={(e) => setPacienteId(e.target.value)}
            disabled={cargandoCatalogos}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
          >
            <option value="">
              {cargandoCatalogos ? 'Cargando pacientes...' : 'Selecciona un paciente'}
            </option>
            {pacientes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombres} {p.apellidos} ({p.cedula})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Laboratorio externo
          </label>
          <select
            value={laboratorioId}
            onChange={(e) => setLaboratorioId(e.target.value)}
            disabled={cargandoCatalogos}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
          >
            <option value="">
              {cargandoCatalogos ? 'Cargando laboratorios...' : 'Interno / Sin lab externo'}
            </option>
            {laboratorios.map((lab) => (
              <option key={lab.id} value={lab.id}>
                {lab.nombre} (SLA: {lab.tiempo_sla_horas}h)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Tipo de muestra *
          </label>
          <input
            type="text"
            value={tipoMuestra}
            onChange={(e) => setTipoMuestra(e.target.value)}
            placeholder="Ej. Sangre venosa, Orina, Hisopado"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Exámenes solicitados *
          </label>
          <input
            type="text"
            value={examenesSolicitados}
            onChange={(e) => setExamenesSolicitados(e.target.value)}
            placeholder="Ej. Biometría hemática, Glucosa, Perfil lipídico"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={guardando}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          <PlusCircle className="h-4 w-4" />
          {guardando ? 'Guardando...' : 'Registrar orden'}
        </button>
      </div>
    </form>
  );
}