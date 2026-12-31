'use client';

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';

interface OrdenQrCardProps {
  codigoOrden: string;
  tokenAccesoQr: string;
}

export default function OrdenQrCard({
  codigoOrden,
  tokenAccesoQr,
}: OrdenQrCardProps) {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL || 'https://comunilab.vercel.app';
  const urlConsulta = `${baseUrl}/consulta/${tokenAccesoQr}`;

  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 bg-white p-4 text-center shadow-sm print:shadow-none">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
        Acceso QR — {codigoOrden}
      </p>
      <QRCodeSVG value={urlConsulta} size={148} level="M" />
      <p className="max-w-[220px] break-all text-[11px] text-slate-600">
        {urlConsulta}
      </p>
    </div>
  );
}