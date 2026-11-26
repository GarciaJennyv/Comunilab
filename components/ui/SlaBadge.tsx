'use client';

import React from 'react';

interface SlaBadgeProps {
  fechaLimiteSla?: string | null;
  estado?: string | null;
}

export function SlaBadge({ fechaLimiteSla, estado }: SlaBadgeProps) {
  const estadoNormalizado = (estado ?? '').toLowerCase();

  if (
    estadoNormalizado.includes('entregad') ||
    estadoNormalizado.includes('completad') ||
    estadoNormalizado.includes('resultado')
  ) {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
        Completado
      </span>
    );
  }

  if (!fechaLimiteSla) {
    return (
      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
        Sin SLA
      </span>
    );
  }

  const limiteMs = new Date(fechaLimiteSla).getTime();
  const ahoraMs = Date.now();
  const horasRestantes = (limiteMs - ahoraMs) / (1000 * 60 * 60);

  if (horasRestantes < 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">
        Vencido ({Math.abs(Math.round(horasRestantes))}h)
      </span>
    );
  }

  if (horasRestantes <= 6) {
    return (
      <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
        Por vencer ({Math.max(1, Math.round(horasRestantes))}h)
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-medium text-sky-800">
      A tiempo ({Math.round(horasRestantes)}h)
    </span>
  );
}