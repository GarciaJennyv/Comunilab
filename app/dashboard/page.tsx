'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { listarOrdenes } from '@/services/ordenes.service';
import { listarPacientes } from '@/services/pacientes.service';
import { listarLaboratoriosExternos } from '@/services/laboratorios.service';
import { SlaBadge } from '@/components/ui/SlaBadge';
import {
  ClipboardList,
  Users,
  Building2,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';

interface OrdenResumen {
  id: string;
  codigo_orden: string;
  estado: string | null;
  fecha_limite_sla: string | null;
  tipo_muestra: string;
  pacientes: {
    nombres: string;
    apellidos: string;
  } | null;
}

export default function DashboardHomePage() {
  const [totalPacientes, setTotalPacientes] = useState(0);
  const [totalLaboratorios, setTotalLaboratorios] = useState(0);
  const [ordenes, setOrdenes] = useState<OrdenResumen[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function cargarResumen() {
    try {
      setCargando(true);
      setErrorMsg(null);

      const [pacientesData, labsData, ordenesData] = await Promise.all([
        listarPacientes(),
        listarLaboratoriosExternos(),
        listarOrdenes(),
      ]);

      setTotalPacientes(pacientesData?.length ?? 0);
      setTotalLaboratorios(labsData?.length ?? 0);
      setOrdenes((ordenesData as unknown as OrdenResumen[]) ?? []);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar las métricas del panel.'
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarResumen();
  }, []);

  const ahoraMs = Date.now();
  const ordenesCriticas = ordenes.filter((o) => {
    const estado = (o.estado ?? '').toLowerCase();
    if (
      estado.includes('entregad') ||
      estado.includes('completad') ||
      estado.includes('resultado')
    ) {
      return false;
    }
    if (!o.fecha_limite_sla) return false;
    const horasRestantes =
      (new Date(o.fecha_limite_sla).getTime() - ahoraMs) / (1000 * 60 * 60);
    return horasRestantes <= 6;
  });

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Panel de Control — ComuniLab
          </h1>
          <p className="text-sm text-slate-600">
            Vista general de órdenes, pacientes, laboratorios externos y alertas SLA.
          </p>
        </div>

        <button
          type="button"
          onClick={cargarResumen}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Tarjetas KPI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Órdenes registradas</span>
            <ClipboardList className="h-5 w-5 text-slate-700" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {cargando ? '—' : ordenes.length}
          </div>
          <Link
            href="/dashboard/ordenes"
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline"
          >
            Ver órdenes <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Pacientes</span>
            <Users className="h-5 w-5 text-slate-700" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {cargando ? '—' : totalPacientes}
          </div>
          <Link
            href="/dashboard/pacientes"
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline"
          >
            Gestionar pacientes <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Laboratorios Ext.</span>
            <Building2 className="h-5 w-5 text-slate-700" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {cargando ? '—' : totalLaboratorios}
          </div>
          <Link
            href="/dashboard/laboratorios"
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline"
          >
            Ver convenios SLA <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">SLA crítico / vencido</span>
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {cargando ? '—' : ordenesCriticas.length}
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Órdenes activas con $\le 6\text{ h}$ o vencidas
          </p>
        </div>
      </div>

      {/* Órdenes recientes */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Órdenes recientes
          </h2>
          <Link
            href="/dashboard/ordenes"
            className="text-xs font-medium text-sky-700 hover:underline"
          >
            Ver todas
          </Link>
        </div>

        {cargando ? (
          <p className="py-6 text-center text-sm text-slate-500">
            Cargando órdenes recientes...
          </p>
        ) : ordenes.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            Aún no hay órdenes registradas. Ve a Órdenes y Muestras para crear la primera.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {ordenes.slice(0, 5).map((orden) => (
              <li
                key={orden.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <Link
                    href={`/dashboard/ordenes/${orden.id}`}
                    className="text-sm font-semibold text-slate-900 hover:underline"
                  >
                    {orden.codigo_orden}
                  </Link>
                  <span className="mx-2 text-slate-300">•</span>
                  <span className="text-sm text-slate-700">
                    {orden.pacientes
                      ? `${orden.pacientes.nombres} ${orden.pacientes.apellidos}`
                      : 'Paciente'}
                  </span>
                  <span className="block text-xs text-slate-500 sm:ml-2 sm:inline">
                    ({orden.tipo_muestra} — {orden.estado ?? 'Pendiente'})
                  </span>
                </div>

                <SlaBadge
                  fechaLimiteSla={orden.fecha_limite_sla}
                  estado={orden.estado}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}