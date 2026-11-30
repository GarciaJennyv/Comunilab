'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase/client';
import { registrarBitacora } from '@/services/bitacora.service';
import { FlaskConical, LogIn, AlertCircle } from 'lucide-react';

const ROLES_AUTORIZADOS = [
  'admin',
  'administrador',
  'auxiliar',
  'bioanalista',
  'laboratorista',
  'recepcion',
  'recepcionista',
  'personal_laboratorio',
];
export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Ingresa tu correo electrónico y contraseña.');
      return;
    }

    try {
      setCargando(true);

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        setErrorMsg(
          error?.message === 'Invalid login credentials'
            ? 'Correo o contraseña incorrectos.'
            : error?.message ?? 'No se pudo iniciar sesión.'
        );
        return;
      }

      // Verificar que el usuario pertenezca al personal autorizado en perfiles
    const { data: perfil, error: perfilError } = await supabase
        .from('perfiles')
        .select('rol, nombres, apellidos')
        .eq('id', data.user.id)
        .maybeSingle();

      if (perfilError) {
        await supabase.auth.signOut();
        setErrorMsg(`Error consultando perfil: ${perfilError.message}`);
        return;
      }

      const rolNormalizado = (perfil?.rol ?? '').trim().toLowerCase();
      const estaAutorizado =
        Boolean(perfil) && ROLES_AUTORIZADOS.includes(rolNormalizado);

      if (!estaAutorizado) {
        await supabase.auth.signOut();
        setErrorMsg(
          'Acceso denegado: tu cuenta no está registrada como personal autorizado del laboratorio.'
        );
        return;
      }

      try {
        await registrarBitacora({
          usuario_identificador: data.user.email ?? data.user.id,
          rol_usuario: perfil!.rol,
          accion: `Inicio de sesión autorizado (${perfil!.nombres} ${perfil!.apellidos})`,
        });
      } catch (bitacoraErr) {
        console.error('Error al registrar bitácora:', bitacoraErr);
      }

      router.replace('/dashboard');
      router.refresh();
    } catch (err: unknown) {
      await supabase.auth.signOut();
      const detalle =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err !== null && 'message' in err
            ? String((err as { message: unknown }).message)
            : JSON.stringify(err);
      setErrorMsg(
        detalle && detalle !== '{}'
          ? `Error al iniciar sesión: ${detalle}`
          : 'Ocurrió un error inesperado al iniciar sesión.'
      );
  
    
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-700 text-white">
            <FlaskConical className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">ComuniLab</h1>
          <p className="mt-1 text-sm text-slate-600">
            Acceso exclusivo para personal autorizado del laboratorio
          </p>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Correo 
            </label>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="personal@comunilab.ec"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Contraseña
            </label>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={cargando}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" />
            {cargando ? 'Verificando acceso...' : 'Iniciar sesión'}
          </button>
        </form>

        <div className="border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
          ¿Eres paciente?{' '}
          <Link href="/" className="font-medium text-emerald-700 hover:underline">
            Consultar resultados de exámenes
          </Link>
        </div>
      </div>
    </div>
  );
}