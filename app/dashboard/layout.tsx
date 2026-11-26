'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import {
  LayoutDashboard,
  ClipboardList,
  Users,
  Building2,
  ShieldCheck,
  FlaskConical,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

const navItems = [
  { href: '/dashboard', label: 'Resumen', icon: LayoutDashboard },
  { href: '/dashboard/ordenes', label: 'Órdenes y Muestras', icon: ClipboardList },
  { href: '/dashboard/pacientes', label: 'Pacientes', icon: Users },
  { href: '/dashboard/laboratorios', label: 'Laboratorios Ext.', icon: Building2 },
  { href: '/dashboard/bitacora', label: 'Bitácora', icon: ShieldCheck },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [usuarioCorreo, setUsuarioCorreo] = useState<string | null>(null);

  useEffect(() => {
    async function cargarUsuario() {
      const { data } = await supabase.auth.getUser();
      setUsuarioCorreo(data.user?.email ?? null);
    }
    cargarUsuario();
  }, []);

  async function handleCerrarSesion() {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Barra superior móvil */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2 font-bold">
          <FlaskConical className="h-5 w-5 text-slate-900" />
          <span>ComuniLab</span>
        </div>
        <button
          type="button"
          onClick={() => setMenuAbierto((prev) => !prev)}
          className="rounded-lg p-2 text-slate-700 hover:bg-slate-100"
          aria-label="Abrir menú"
        >
          {menuAbierto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={`${
            menuAbierto ? 'block' : 'hidden'
          } fixed inset-y-0 left-0 z-40 w-64 border-r border-slate-200 bg-white lg:static lg:block`}
        >
          <div className="flex h-full flex-col justify-between p-4">
            <div className="space-y-6">
              <div className="hidden items-center gap-2.5 px-2 py-1 lg:flex">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
                  <FlaskConical className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-base font-bold leading-tight">ComuniLab</div>
                  <div className="text-[11px] text-slate-500">Gestión Clínica</div>
                </div>
              </div>

              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const activo =
                    item.href === '/dashboard'
                      ? pathname === '/dashboard'
                      : pathname.startsWith(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuAbierto(false)}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        activo
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-4">
              {usuarioCorreo && (
                <div className="truncate px-2 text-xs text-slate-500">
                  {usuarioCorreo}
                </div>
              )}
              <button
                type="button"
                onClick={handleCerrarSesion}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Contenido principal */}
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}