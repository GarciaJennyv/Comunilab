import { supabase } from '@/lib/supabase/client';

export interface RegistroBitacora {
  orden_id?: string | null;
  usuario_identificador?: string | null;
  rol_usuario?: string | null;
  accion: string;
}

export async function registrarBitacora(registro: RegistroBitacora) {
  const accionLimpia = registro.accion?.trim() ?? '';
  if (!accionLimpia) {
    throw new Error('La descripción de la acción en bitácora es obligatoria.');
  }

  const payload = {
    orden_id: registro.orden_id?.trim() || null,
    usuario_identificador: registro.usuario_identificador?.trim() || null,
    rol_usuario: registro.rol_usuario?.trim() || null,
    accion: accionLimpia,
  };

  const { data, error } = await supabase
    .from('bitacora_accesos')
    .insert([payload])
    .select()
    .single();

  if (error) {
    throw new Error(
      error.details
        ? `Error en bitacora_accesos: ${error.message} (${error.details})`
        : `Error en bitacora_accesos: ${error.message}`
    );
  }

  return data;
}

export async function listarBitacora(limite = 100) {
  const limiteSeguro = Number.isFinite(limite) && limite > 0 ? Math.floor(limite) : 100;

  const { data, error } = await supabase
    .from('bitacora_accesos')
    .select(`
      *,
      ordenes_muestras (codigo_orden)
    `)
    .order('fecha_hora', { ascending: false })
    .limit(limiteSeguro);

  if (error) {
    throw new Error(
      error.details
        ? `Error al listar bitacora_accesos: ${error.message} (${error.details})`
        : `Error al listar bitacora_accesos: ${error.message}`
    );
  }

  return data ?? [];
}