import React from 'react';
import Link from 'next/link';
import {
  Dna,
  Microscope,
  ShieldCheck,
  UserCheck,
  Cpu,
  LogIn,
  QrCode,
  MessageCircle,
  FlaskConical,
  HeartHandshake,
  Clock,
  CheckCircle2,
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Barra superior */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-700 to-cyan-600 text-white shadow-sm">
              <Dna className="h-6 w-6" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-sky-950">
                ComuniLab
              </span>
              <span className="block text-[11px] font-medium uppercase tracking-wider text-cyan-700">
                Laboratorio Clínico
              </span>
            </div>
          </div>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/consulta"
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-900 transition hover:bg-sky-100 sm:text-sm"
            >
              <QrCode className="h-4 w-4 text-cyan-700" />
              <span>Consultar Resultados</span>
            </Link>

            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-800 sm:text-sm"
            >
              <LogIn className="h-4 w-4" />
              <span>Acceso Personal</span>
            </Link>
          </nav>
        </div>
      </header>

      {/* Banner Hero inspirado en BioNova */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <section className="overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-md">
          <div className="relative bg-gradient-to-r from-sky-100 via-cyan-50 to-sky-100 px-6 py-10 sm:px-12 sm:py-14">
            {/* Etiqueta secundaria tipo Nova Kid */}
            <div className="mb-6 flex justify-end">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-200 bg-white/90 px-3.5 py-1 text-xs font-bold text-sky-900 shadow-sm">
                <HeartHandshake className="h-4 w-4 text-cyan-600" />
                Atención Familiar y Pediátrica
              </span>
            </div>

            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="flex flex-col items-center text-center lg:col-span-8 lg:items-start lg:text-left">
                <div className="mb-4 flex items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-cyan-500 bg-white text-sky-900 shadow-sm">
                    <Dna className="h-9 w-9 text-cyan-600" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-sky-950 sm:text-5xl">
                      ComuniLab
                    </h1>
                    <p className="mt-1 text-xs font-bold uppercase tracking-[0.25em] text-sky-800 sm:text-sm">
                      — Laboratorio Clínico —
                    </p>
                  </div>
                </div>

                <p className="max-w-xl text-base text-slate-700 sm:text-lg">
                  Resultados confiables, rápidos y accesibles para ti y tu familia.
                  Gestión integral de muestras clínicas y consulta digital segura.
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 rounded-xl bg-sky-900 px-5 py-3 text-sm font-semibold text-white shadow transition hover:bg-sky-800"
                  >
                    <LogIn className="h-4 w-4" />
                    Ingresar al Sistema
                  </Link>

                  <Link
                    href="/consulta"
                    className="inline-flex items-center gap-2 rounded-xl border border-sky-300 bg-white px-5 py-3 text-sm font-semibold text-sky-900 shadow-sm transition hover:bg-sky-50"
                  >
                    <QrCode className="h-4 w-4 text-cyan-600" />
                    Ver mis Exámenes (QR)
                  </Link>
                </div>
              </div>

              {/* Ilustración clínica derecha */}
              <div className="flex justify-center lg:col-span-4">
                <div className="relative flex w-full max-w-xs flex-col items-center rounded-2xl border border-cyan-100 bg-white/80 p-6 text-center shadow-sm backdrop-blur">
                  <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-tr from-sky-900 to-cyan-600 text-white shadow-md">
                    <Microscope className="h-10 w-10" />
                  </div>
                  <p className="text-sm font-bold text-sky-950">
                    Diagnóstico y Trazabilidad
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Control de muestras, tiempos SLA con laboratorios externos y
                    entrega digital de resultados.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Franja azul oscuro con los 4 pilares de confianza */}
          <div className="bg-sky-950 px-6 py-5 text-white sm:px-10">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cyan-400/50 bg-sky-900 text-cyan-300">
                  <Microscope className="h-5 w-5" />
                </div>
                <span className="text-sm font-medium leading-tight">
                  Análisis confiables
                </span>
              </div>
              

              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cyan-400/50 bg-sky-900 text-cyan-300">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <span className="text-sm font-medium leading-tight">
                  Calidad y seguridad
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cyan-400/50 bg-sky-900 text-cyan-300">
                  <UserCheck className="h-5 w-5" />
                </div>
                <span className="text-sm font-medium leading-tight">
                  Atención personalizada
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cyan-400/50 bg-sky-900 text-cyan-300">
                  <Cpu className="h-5 w-5" />
                </div>
                <span className="text-sm font-medium leading-tight">
                  Tecnología avanzada
                </span>
              </div>
            </div>
          </div>

          {/* Tarjeta inferior tipo perfil institucional */}
          <div className="flex flex-col items-start justify-between gap-4 border-t border-slate-100 bg-white px-6 py-6 sm:flex-row sm:items-center sm:px-10">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-cyan-600 bg-sky-50 text-sky-950">
                <FlaskConical className="h-8 w-8 text-cyan-700" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  ComuniLab Laboratorio Clínico
                </h2>
                <p className="text-sm text-slate-600">
                  Resultados confiables, rápidos y accesibles para ti y tu familia.
                </p>
                <span className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <CheckCircle2 className="h-3.5 w-3.5 text-cyan-600" />
                  Laboratorio médico • Atención particular y con orden médica
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="https://wa.me/593999999999"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-sky-700"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>

              <Link
                href="/consulta"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-200"
              >
                <Clock className="h-4 w-4" />
                Estado de mi orden
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}