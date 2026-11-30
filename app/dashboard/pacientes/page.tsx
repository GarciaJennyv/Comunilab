'use client';

import React, { useEffect, useState } from 'react';
import {
  listarPacientes,
  crearPaciente,
  type NuevoPaciente,
} from '@/services/pacientes.service';
import { registrarBitacora } from '@/services/bitacora.service';
import { Search, UserPlus, RefreshCw, CheckCircle2 } from 'lucide-react';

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

export default function PacientesPage() {
  const [pacientes, setPacientes] = useState<PacienteItem[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Estado del formulario de registro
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

  async function cargarPacientes() {
    try {
      setCargando(true);
      setErrorMsg(null);
      const data = await listarPacientes();
      setPacientes((data as PacienteItem[]) ?? []);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Error al cargar los pacientes.'
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarPacientes();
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

      await cargarPacientes();
    } catch (err: unknown) {
      setErrorForm(
        err instanceof Error ? err.message : 'No se pudo registrar el paciente.'
      );
      
    } finally {
      setGuardando(false);
    }
  }

  const pacientesFiltrados = pacientes.filter((p) => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return true;
    const nombreCompleto = `${p.nombres} ${p.apellidos}`.toLowerCase();
    const codigo = (p.codigo_anonimizado ?? p.codigo_paciente ?? '').toLowerCase();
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
            Registro, consulta y búsqueda de pacientes del laboratorio clínico.
          </p>
        </div>

        <button
          type="button"
          onClick={cargarPacientes}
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
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {cargando ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Cargando pacientes...
                </td>
              </tr>
            ) : pacientesFiltrados.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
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
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}