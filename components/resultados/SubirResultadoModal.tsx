'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { subirResultadoOrden } from '@/services/resultados.service';
import { actualizarEstadoOrden } from '@/services/ordenes.service';
import { registrarBitacora } from '@/services/bitacora.service';
import { Upload, X } from 'lucide-react';

interface SubirResultadoModalProps {
  ordenId: string;
  codigoOrden: string;
  abierto: boolean;
  onCerrar: () => void;
  onResultadoSubido: () => void;
}

export function SubirResultadoModal({
  ordenId,
  codigoOrden,
  abierto,
  onCerrar,
  onResultadoSubido,
}: SubirResultadoModalProps) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [observaciones, setObservaciones] = useState('');
  const [marcarCompletado, setMarcarCompletado] = useState(true);
  const [subiendo, setSubiendo] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!abierto) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!archivo) {
      setErrorMsg('Selecciona un archivo para subir el resultado.');
      return;
    }

    try {
      setSubiendo(true);
      await subirResultadoOrden({
        ordenId,
        archivo,
        observaciones: observaciones.trim() || undefined,
      });

      if (marcarCompletado) {
        await actualizarEstadoOrden(ordenId, 'Resultado disponible');
      }

      try {
        const { data: authData } = await supabase.auth.getUser();
        const usuario = authData?.user?.email || 'comunilab@gmail.com';
        await registrarBitacora({
          orden_id: ordenId,
          usuario_identificador: usuario,
          rol_usuario: 'ADMIN',
          accion: `Carga de resultado (${archivo.name}) en orden ${codigoOrden}`,
        });
      } catch (bitacoraError) {
        console.error('Error al registrar en bitácora:', bitacoraError);
      }

      setArchivo(null);
      setObservaciones('');
      onResultadoSubido();
      onCerrar();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Error al subir el resultado.'
      );
    } finally {
      setSubiendo(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">
            Subir resultado — {codigoOrden}
          </h3>
          <button
            type="button"
            onClick={onCerrar}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Archivo del resultado *
            </label>
            <input
              type="file"
              onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
              className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-700"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Observaciones clínicas
            </label>
            <textarea
              rows={3}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Notas adicionales para el médico o paciente..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={marcarCompletado}
              onChange={(e) => setMarcarCompletado(e.target.checked)}
              className="rounded border-slate-300"
            />
            Marcar orden como &ldquo;Resultado disponible&rdquo;
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onCerrar}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={subiendo}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {subiendo ? 'Subiendo...' : 'Guardar resultado'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}