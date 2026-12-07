'use client';

import React, { useEffect, useState } from 'react';
import {
  listarPacientes,
  crearPaciente,
  type NuevoPaciente,
} from '@/services/pacientes.service';
import { crearOrden } from '@/services/ordenes.service';
import { listarLaboratoriosExternos } from '@/services/laboratorios.service';
import { registrarBitacora } from '@/services/bitacora.service';
import {
  Search,
  UserPlus,
  RefreshCw,
  CheckCircle2,
  FilePlus2,
} from 'lucide-react';

interface PacienteItem {
  id: string;
  cedula: string;
  codigo_anonimizado?: string | null;
  codigo_paciente?: string | null;
  nombres: string;
  apellidos: string;
  fecha_nacimiento: string | null;
  telefono: string | null;
  correo: string | null;
  creado_en: string | null;
}

interface LaboratorioOption {
  id: number;
  nombre: string;
  tiempo_sla_horas: number | null;
}

export default function PacientesPage() {
  const [pacientes, setPacientes] = useState<PacienteItem[]>([]);
  const [laboratorios, setLaboratorios] = useState<LaboratorioOption[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Estado del formulario de registro de paciente
  const [cedula, setCedula] = useState('');
  const [codigoPaciente, setCodigoPaciente] = useState('');
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');

  const [guardando, setGuardando] = useState(false);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);
  const [errorForm, setErrorForm] = useState<string | null>(null);

  // Estado del formulario de registro de orden de examen
  const [pacienteIdOrden, setPacienteIdOrden] = useState('');
  const [codigoOrden, setCodigoOrden] = useState('');
  const [tipoSolicitud, setTipoSolicitud] = useState<'particular' | 'orden_medica'>(
    'particular'
  );
  const [medicoSolicitante, setMedicoSolicitante] = useState('');
  const [laboratorioExternoId, setLaboratorioExternoId] = useState('');
  const [tipoMuestra, setTipoMuestra] = useState('');
  const [examenesSolicitados, setExamenesSolicitados] = useState('');

  const [guardandoOrden, setGuardandoOrden] = useState(false);
  const [mensajeExitoOrden, setMensajeExitoOrden] = useState<string | null>(null);
  const [errorFormOrden, setErrorFormOrden] = useState<string | null>(null);

  async function cargarDatos() {
    try {
      setCargando(true);
      setErrorMsg(null);
      const [pacientesData, labsData] = await Promise.all([
        listarPacientes(),
        listarLaboratoriosExternos(),
      ]);
      setPacientes((pacientesData as PacienteItem[]) ?? []);
      setLaboratorios((labsData as LaboratorioOption[]) ?? []);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Error al cargar los datos.'
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  async function handleCrearPaciente(e: React.FormEvent) {
    e.preventDefault();
    setMensajeExito(null);
    setErrorForm(null);

    if (!cedula.trim() || !nombres.trim() || !apellidos.trim()) {
      setErrorForm('Completa al menos la cédula, nombres y apellidos.');
      return;
    }

    try {
      setGuardando(true);

      const payload: NuevoPaciente = {
        cedula: cedula.trim(),
        codigo_paciente: codigoPaciente.trim() || undefined,
        nombres: nombres.trim(),
        apellidos: apellidos.trim(),
        fecha_nacimiento: fechaNacimiento || undefined,
        telefono: telefono.trim() || undefined,
        correo: correo.trim() || undefined,
      };
      const creado = await crearPaciente(payload);

      try {
        await registrarBitacora({
          accion: `Registro de paciente ${creado.nombres} ${creado.apellidos} (CI: ${creado.cedula})`,
        });
      } catch (bitacoraErr) {
        console.error('No se pudo registrar en bitácora:', bitacoraErr);
      }

      setCedula('');
      setCodigoPaciente('');
      setNombres('');
      setApellidos('');
      setFechaNacimiento('');
      setTelefono('');
      setCorreo('');
      setMensajeExito(
        `Paciente ${creado.nombres} ${creado.apellidos} registrado correctamente.`
      );

      await cargarDatos();

      if (creado?.id) {
        setPacienteIdOrden(creado.id);
      }
    } catch (err: unknown) {
      setErrorForm(
        err instanceof Error ? err.message : 'No se pudo registrar el paciente.'
      );
    } finally {
      setGuardando(false);
    }
  }

  async function handleCrearOrden(e: React.FormEvent) {
    e.preventDefault();
    setMensajeExitoOrden(null);
    setErrorFormOrden(null);

    if (
      !pacienteIdOrden ||
      !codigoOrden.trim() ||
      !laboratorioExternoId ||
      !tipoMuestra.trim() ||
      !examenesSolicitados.trim()
    ) {
      setErrorFormOrden(
        'Completa paciente, código de orden, laboratorio externo, tipo de muestra y exámenes solicitados.'
      );
      return;
    }

    if (tipoSolicitud === 'orden_medica' && !medicoSolicitante.trim()) {
      setErrorFormOrden(
        'Ingresa el nombre del médico solicitante para una orden médica.'
      );
      return;
    }

    try {
      setGuardandoOrden(true);

      const labSeleccionado = laboratorios.find(
        (l) => String(l.id) === String(laboratorioExternoId)
      );

      let fechaLimiteSla: string | undefined;
      if (labSeleccionado?.tiempo_sla_horas) {
        const limite = new Date(
          Date.now() + labSeleccionado.tiempo_sla_horas * 60 * 60 * 1000
        );
        fechaLimiteSla = limite.toISOString();
      }

      const ordenCreada = await crearOrden({
        codigo_orden: codigoOrden.trim(),
        paciente_id: pacienteIdOrden,
        laboratorio_externo_id: Number(laboratorioExternoId),
        tipo_muestra: tipoMuestra.trim(),
        examenes_solicitados: examenesSolicitados.trim(),
        tipo_solicitud: tipoSolicitud,
        medico_solicitante:
          tipoSolicitud === 'orden_medica' ? medicoSolicitante.trim() : undefined,
        fecha_limite_sla: fechaLimiteSla,
      });

      try {
        await registrarBitacora({
          accion: `Registro de orden ${ordenCreada.codigo_orden} (${tipoSolicitud === 'orden_medica' ? 'Orden médica' : 'Particular'})`,
        });
      } catch (bitacoraErr) {
        console.error('No se pudo registrar en bitácora:', bitacoraErr);
      }

      setCodigoOrden('');
      setTipoSolicitud('particular');
      setMedicoSolicitante('');
      setLaboratorioExternoId('');
      setTipoMuestra('');
      setExamenesSolicitados('');
      setMensajeExitoOrden(
        `Orden ${ordenCreada.codigo_orden} registrada correctamente.`
      );
    } catch (err: unknown) {
      setErrorFormOrden(
        err instanceof Error ? err.message : 'No se pudo registrar la orden.'
      );
    } finally {
      setGuardandoOrden(false);
    }
  }

  const pacientesFiltrados = pacientes.filter((p) => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return true;
    const nombreCompleto = `${p.nombres} ${p.apellidos}`.toLowerCase();
    const codigo = (
      p.codigo_anonimizado ??
      p.codigo_paciente ??
      ''
    ).toLowerCase();
    return (
      p.cedula.toLowerCase().includes(q) ||
      nombreCompleto.includes(q) ||
      codigo.includes(q) ||
      (p.correo ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pacientes</h1>
          <p className="text-sm text-slate-600">
            Registro, consulta y búsqueda de pacientes y solicitudes de examen.
          </p>
        </div>

        <button
          type="button"
          onClick={cargarDatos}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {/* Formulario de nuevo paciente */}
      <form
        onSubmit={handleCrearPaciente}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-slate-700" />
          <h2 className="text-lg font-semibold text-slate-900">
            Registrar Nuevo Paciente
          </h2>
        </div>

        {errorForm && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {errorForm}
          </div>
        )}

        {mensajeExito && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{mensajeExito}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Cédula *
            </label>
            <input
              type="text"
              value={cedula}
              onChange={(e) => setCedula(e.target.value)}
              placeholder="Ej. 1723456789"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Código paciente
            </label>
            <input
              type="text"
              value={codigoPaciente}
              onChange={(e) => setCodigoPaciente(e.target.value)}
              placeholder="Ej. PAC-001"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Nombres *
            </label>
            <input
              type="text"
              value={nombres}
              onChange={(e) => setNombres(e.target.value)}
              placeholder="Nombres"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Apellidos *
            </label>
            <input
              type="text"
              value={apellidos}
              onChange={(e) => setApellidos(e.target.value)}
              placeholder="Apellidos"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Fecha de nacimiento
            </label>
            <input
              type="date"
              value={fechaNacimiento}
              onChange={(e) => setFechaNacimiento(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Teléfono
            </label>
            <input
              type="text"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="Ej. 0991234567"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Correo electrónico
            </label>
            <input
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="paciente@correo.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={guardando}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <UserPlus className="h-4 w-4" />
            {guardando ? 'Guardando...' : 'Guardar paciente'}
          </button>
        </div>
      </form>

      {/* Formulario para generar orden de examen desde pacientes */}
      <form
        id="registrar-orden-form"
        onSubmit={handleCrearOrden}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <FilePlus2 className="h-5 w-5 text-slate-700" />
          <h2 className="text-lg font-semibold text-slate-900">
            Registrar Orden de Examen
          </h2>
        </div>

        {errorFormOrden && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {errorFormOrden}
          </div>
        )}

        {mensajeExitoOrden && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{mensajeExitoOrden}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Paciente *
            </label>
            <select
              value={pacienteIdOrden}
              onChange={(e) => setPacienteIdOrden(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
            >
              <option value="">Selecciona un paciente...</option>
              {pacientes.map((p) => (
                <option key={p.id} value={p.id}>
                  {(p.codigo_anonimizado ?? p.codigo_paciente)
                    ? `[${p.codigo_anonimizado ?? p.codigo_paciente}] `
                    : ''}
                  {p.nombres} {p.apellidos} — CI: {p.cedula}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Código de orden *
            </label>
            <input
              type="text"
              value={codigoOrden}
              onChange={(e) => setCodigoOrden(e.target.value)}
              placeholder="Ej. ORD-001"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Tipo de solicitud *
            </label>
            <select
              value={tipoSolicitud}
              onChange={(e) =>
                setTipoSolicitud(
                  e.target.value as 'particular' | 'orden_medica'
                )
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
            >
              <option value="particular">Particular</option>
              <option value="orden_medica">Orden médica</option>
            </select>
          </div>

          {tipoSolicitud === 'orden_medica' && (
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Médico solicitante *
              </label>
              <input
                type="text"
                value={medicoSolicitante}
                onChange={(e) => setMedicoSolicitante(e.target.value)}
                placeholder="Ej. Dr. Carlos Mendoza"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Laboratorio externo *
            </label>
            <select
              value={laboratorioExternoId}
              onChange={(e) => setLaboratorioExternoId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
            >
              <option value="">Selecciona un laboratorio...</option>
              {laboratorios.map((lab) => (
                <option key={lab.id} value={lab.id}>
                  {lab.nombre}
                  {lab.tiempo_sla_horas ? ` (${lab.tiempo_sla_horas}h SLA)` : ''}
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
              placeholder="Ej. Sangre venosa, Orina"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4">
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

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={guardandoOrden}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <FilePlus2 className="h-4 w-4" />
            {guardandoOrden ? 'Guardando orden...' : 'Guardar orden'}
          </button>
        </div>
      </form>

      {/* Buscador */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por cédula, nombre, código o correo..."
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
        />
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Tabla de pacientes */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Cédula</th>
              <th className="px-4 py-3">Código</th>
              <th className="px-4 py-3">Nombres y Apellidos</th>
              <th className="px-4 py-3">Contacto</th>
              <th className="px-4 py-3">Fecha Nac.</th>
              <th className="px-4 py-3 text-right">Orden</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {cargando ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Cargando pacientes...
                </td>
              </tr>
            ) : pacientesFiltrados.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No hay pacientes registrados que coincidan con la búsqueda.
                </td>
              </tr>
            ) : (
              pacientesFiltrados.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {p.cedula}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {p.codigo_anonimizado ?? p.codigo_paciente ?? '—'}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {p.nombres} {p.apellidos}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div>{p.telefono ?? 'Sin teléfono'}</div>
                    <div className="text-slate-500">{p.correo ?? 'Sin correo'}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {p.fecha_nacimiento ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setPacienteIdOrden(p.id);
                        document
                          .getElementById('registrar-orden-form')
                          ?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-200"
                    >
                      <FilePlus2 className="h-3.5 w-3.5" />
                      Generar orden
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}