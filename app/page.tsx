'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  FlaskConical,
  Search,
  ClipboardList,
  Users,
  Building2,
  LogIn,
  ShieldCheck,
  X,
} from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const [modalConsultaAbierto, setModalConsultaAbierto] = useState(false);
  const [token, setToken] = useState('');
  const [errorToken, setErrorToken] = useState<string | null>(null);
  const [avisoPrivacidadVisible, setAvisoPrivacidadVisible] = useState(true);

  function handleIrConsulta(e: React.FormEvent) {
    e.preventDefault();
    const limpio = token.trim();
    if (!limpio) {
      setErrorToken('Ingresa el token o código de consulta de la orden.');
      return;
    }
    setErrorToken(null);
    setModalConsultaAbierto(false);
    router.push(`/consulta/${encodeURIComponent(limpio)}`);
  }

  const tarjetasAccion = [
    {
      titulo: 'Consulta tus Resultados',
      descripcion:
        'Revisa el estado de tu muestra y descarga tus informes en PDF con tu token.',
      textoBoton: 'Ingresar',
      icono: Search,
      onClick: () => {
        setErrorToken(null);
        setModalConsultaAbierto(true);
      },
    },
    {
      titulo: 'Órdenes y Muestras',
      descripcion:
        'Registra muestras clínicas, controla tiempos SLA y gestiona estados de proceso.',
      textoBoton: 'Ver órdenes',
      icono: ClipboardList,
      href: '/dashboard/ordenes',
    },
    {
      titulo: 'Registro de Pacientes',
      descripcion:
        'Busca pacientes por cédula o nombre y administra su información de contacto.',
      textoBoton: 'Ver pacientes',
      icono: Users,
      href: '/dashboard/pacientes',
    },
    {
      titulo: 'Laboratorios Externos',
      descripcion:
        'Consulta laboratorios aliados y sus horas de respuesta comprometidas (SLA).',
      textoBoton: 'Ver convenios',
      icono: Building2,
      href: '/dashboard/laboratorios',
    },
    {
      titulo: 'Panel y Auditoría',
      descripcion:
        'Accede al panel principal, bitácora de accesos e inicio de sesión del personal.',
      textoBoton: 'Ir al panel',
      icono: ShieldCheck,
      href: '/dashboard',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-900">
      {/* Barra superior */}
      <header className="border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700 text-white">
              <FlaskConical className="h-6 w-6" />
            </div>
            <div>
              <span className="block text-lg font-extrabold tracking-tight text-emerald-800">
                ComuniLab
              </span>
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Laboratorio Clínico
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-700 md:flex">
            <Link href="/" className="text-emerald-700 font-semibold">
              Inicio
            </Link>
            <Link href="/dashboard" className="hover:text-emerald-700">
              Dashboard
            </Link>
            <Link href="/dashboard/ordenes" className="hover:text-emerald-700">
              Órdenes
            </Link>
            <Link href="/dashboard/pacientes" className="hover:text-emerald-700">
              Pacientes
            </Link>
            <Link href="/dashboard/laboratorios" className="hover:text-emerald-700">
              Laboratorios
            </Link>
            <Link href="/dashboard/bitacora" className="hover:text-emerald-700">
              Bitácora
            </Link>
          </nav>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <LogIn className="h-4 w-4" />
            Iniciar sesión
          </Link>
        </div>
      </header>

      {/* Banner principal */}
      <section className="relative h-64 w-full bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-800 sm:h-72">
        <div className="mx-auto flex h-full max-w-7xl flex-col justify-center px-4 pb-12 sm:px-6">
          <span className="mb-2 inline-block w-fit rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-200">
            Atención y Seguimiento de Muestras Clínicas
          </span>
          <h1 className="max-w-2xl text-2xl font-extrabold text-white sm:text-4xl">
            Resultados confiables, control SLA y trazabilidad en tiempo real.
          </h1>
          <p className="mt-2 max-w-xl text-sm text-emerald-100/90">
            Consulta informes con tu código de acceso o gestiona el flujo completo del
            laboratorio desde un solo lugar.
          </p>
        </div>
      </section>

      {/* Tarjetas de acceso rápido superpuestas */}
      <main className="mx-auto -mt-14 w-full max-w-7xl flex-1 px-4 pb-16 sm:px-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {tarjetasAccion.map((card) => {
            const Icon = card.icono;
            return (
              <div
                key={card.titulo}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-md transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div>
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h2 className="text-base font-bold text-slate-900">
                    {card.titulo}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {card.descripcion}
                  </p>
                </div>

                <div className="mt-5">
                  {card.onClick ? (
                    <button
                      type="button"
                      onClick={card.onClick}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <Search className="h-3.5 w-3.5" />
                      {card.textoBoton}
                    </button>
                  ) : (
                    <Link
                      href={card.href!}
                      className="flex w-full items-center justify-center rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      {card.textoBoton}
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Modal rápido para consultar por token */}
      {modalConsultaAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Consultar Resultados por Token
              </h3>
              <button
                type="button"
                onClick={() => setModalConsultaAbierto(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                aria-label="Cerrar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleIrConsulta} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Token de consulta / código QR
                </label>
                <input
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Ej. abc123-token-orden"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
                {errorToken && (
                  <p className="mt-1 text-xs text-red-600">{errorToken}</p>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalConsultaAbierto(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  Consultar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Barra inferior de privacidad / trazabilidad */}
      {avisoPrivacidadVisible && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-inner">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row">
            <p>
              ComuniLab protege la confidencialidad de los datos clínicos y registra
              las consultas en su bitácora de auditoría.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAvisoPrivacidadVisible(false)}
                className="rounded-md bg-emerald-700 px-3 py-1.5 font-semibold text-white hover:bg-emerald-800"
              >
                Aceptar
              </button>
              <Link
                href="/dashboard/bitacora"
                className="rounded-md border border-emerald-700 px-3 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                Ver bitácora
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}