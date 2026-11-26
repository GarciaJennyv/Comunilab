'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { listarOrdenes } from '@/services/ordenes.service';
import { SlaBadge } from '@/components/ui/SlaBadge';
import { Search, RefreshCw, Eye } from 'lucide-react';

interface OrdenItem {
  id: string;
  codigo_orden: string;
  tipo_muestra: string;
  examenes_solicitados: string;
  estado: string | null;
  fecha_toma: string | null;
  fecha_limite_sla: string | null;
  pacientes: {
    cedula: string;
    nombres: string;
    apellidos: string;
  } | null;
  laboratorios_externos: {
    nombre: string;
    tiempo_sla_horas: number;
  } | null;
}

export default function OrdenesPage() {
  const [ordenes, setOrdenes] = useState<OrdenItem[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function cargarOrdenes() {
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
  }

  useEffect(() => {
    cargarOrdenes();
  }, []);

  const ordenesFiltradas = ordenes.filter((orden) => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return true;
    const codigo = (orden.codigo_orden ?? '').toLowerCase();
    const cedula = (orden.pacientes?.cedula ?? '').toLowerCase();
    const paciente = `${orden.pacientes?.nombres ?? ''} ${orden.pacientes?.apellidos ?? ''}`.toLowerCase();
    const lab = (orden.laboratorios_externos?.nombre ?? '').toLowerCase();
    return (
      codigo.includes(q) ||
      cedula.includes(q) ||
      paciente.includes(q) ||
      lab.includes(q)
    );
  });

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Órdenes y Muestras
          </h1>
          <p className="text-sm text-slate-600">
            Seguimiento de muestras clínicas, laboratorios externos y tiempos SLA.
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

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por código, cédula, paciente o lab..."
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
        />
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Código</th>
              <th className="px-4 py-3">Paciente</th>
              <th className="px-4 py-3">Muestra / Exámenes</th>
              <th className="px-4 py-3">Lab. Externo</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">SLA</th>
              <th className="px-4 py-3 text-right">Acción</th>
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
                  No se encontraron órdenes registradas.
                </td>
              </tr>
            ) : (
              ordenesFiltradas.map((orden) => (
                <tr key={orden.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {orden.codigo_orden}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">
                      {orden.pacientes
                        ? `${orden.pacientes.nombres} ${orden.pacientes.apellidos}`
                        : 'Sin paciente'}
                    </div>
                    <div className="text-xs text-slate-500">
                      {orden.pacientes?.cedula ?? ''}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{orden.tipo_muestra}</div>
                    <div className="text-xs text-slate-500">
                      {orden.examenes_solicitados}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {orden.laboratorios_externos?.nombre ?? 'Interno / No asignado'}
                  </td>
                  <td className="px-4 py-3">{orden.estado ?? 'Pendiente'}</td>
                  <td className="px-4 py-3">
                    <SlaBadge
                      fechaLimiteSla={orden.fecha_limite_sla}
                      estado={orden.estado}
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/dashboard/ordenes/${orden.id}`}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-200"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Detalle
                    </Link>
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