'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { listarBitacora } from '@/services/bitacora.service';

interface ItemBitacora {
  id?: string | number;
  orden_id?: string | null;
  usuario_identificador?: string | null;
  rol_usuario?: string | null;
  accion: string;
  fecha_hora?: string | null;
  ordenes_muestras?: {
    codigo_orden?: string | null;
  } | null;
}

export default function BitacoraPage() {
  const [registros, setRegistros] = useState<ItemBitacora[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [rolFiltro, setRolFiltro] = useState('TODOS');

  async function cargarDatos() {
    try {
      setCargando(true);
      setErrorMsg(null);
      const data = await listarBitacora(100);
      setRegistros((data as ItemBitacora[]) || []);
    } catch (err: unknown) {
      const mensaje =
        err instanceof Error ? err.message : 'No se pudo cargar la bitácora.';
      setErrorMsg(mensaje);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  const rolesDisponibles = useMemo(() => {
    const roles = new Set<string>();
    registros.forEach((r) => {
      if (r.rol_usuario) roles.add(r.rol_usuario);
    });
    return ['TODOS', ...Array.from(roles)];
  }, [registros]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return registros.filter((item) => {
      const coincideRol =
        rolFiltro === 'TODOS' || (item.rol_usuario ?? '') === rolFiltro;
      if (!coincideRol) return false;
      if (!q) return true;

      const codigoOrden = item.ordenes_muestras?.codigo_orden ?? '';
      const usuario = item.usuario_identificador ?? '';
      const accion = item.accion ?? '';

      return (
        codigoOrden.toLowerCase().includes(q) ||
        usuario.toLowerCase().includes(q) ||
        accion.toLowerCase().includes(q)
      );
    });
  }, [registros, busqueda, rolFiltro]);

  function formatearFecha(fecha?: string | null) {
    if (!fecha) return '—';
    const d = new Date(fecha);
    if (Number.isNaN(d.getTime())) return fecha;
    return d.toLocaleString('es-EC', {
      dateStyle: 'short',
      timeStyle: 'medium',
    });
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 text-slate-900">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Bitácora de Accesos y Movimientos
            </h1>
            <p className="text-sm text-slate-500">
              Registro cronológico de acciones y consultas asociadas a órdenes.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={cargarDatos}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Actualizar
            </button>
            <Link
              href="/dashboard"
              className="rounded-lg bg-sky-900 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800"
            >
              Volver al Dashboard
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por orden, usuario o acción..."
            className="min-w-[240px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-700 focus:outline-none"
          />
          <select
            value={rolFiltro}
            onChange={(e) => setRolFiltro(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-sky-700 focus:outline-none"
          >
            {rolesDisponibles.map((rol) => (
              <option key={rol} value={rol}>
                {rol === 'TODOS' ? 'Todos los roles' : rol}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {cargando ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Cargando registros de bitácora...
            </div>
          ) : errorMsg ? (
            <div className="p-8 text-center text-sm text-red-600">
              Error al cargar bitácora: {errorMsg}
            </div>
          ) : filtrados.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No hay registros en la bitácora que coincidan con el filtro.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Fecha / Hora</th>
                    <th className="px-4 py-3">Acción</th>
                    <th className="px-4 py-3">Orden</th>
                    <th className="px-4 py-3">Usuario</th>
                    <th className="px-4 py-3">Rol</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtrados.map((item, idx) => (
                    <tr key={item.id ?? idx} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {formatearFecha(item.fecha_hora)}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {item.accion}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                        {item.ordenes_muestras?.codigo_orden ?? '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                        {item.usuario_identificador ?? '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="inline-flex rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-800">
                          {item.rol_usuario ?? '—'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}