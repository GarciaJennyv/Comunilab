import { supabase } from '@/lib/supabase/client';

export interface NuevaOrden {
  codigo_orden: string;
  paciente_id: string;
  medico_id?: string | null;
  laboratorio_externo_id: number | string;
  tipo_muestra: string;
  examenes_solicitados: string;
  tipo_solicitud?: 'orden_medica' | 'particular' | string | null;
  medico_solicitante?: string | null;
  estado?: string | null;
  fecha_toma?: string | null;
  fecha_limite_sla?: string | null;
  token_acceso_qr?: string | null;
}

export const ESTADOS_ORDEN_VALIDOS = [
  'Pendiente',
  'Tomada',
  'En proceso',
  'Enviada a Lab',
  'Enviada a lab externo',
  'Resultado Recibido',
  'Resultado disponible',
  'Entregado',
] as const;

export type EstadoOrden = (typeof ESTADOS_ORDEN_VALIDOS)[number];

export async function listarOrdenes() {
  const { data, error } = await supabase
    .from('ordenes_muestras')
    .select(`
      id,
      codigo_orden,
      tipo_muestra,
      examenes_solicitados,
      tipo_solicitud,
      medico_solicitante,
      estado,
      fecha_toma,
      fecha_limite_sla,
      token_acceso_qr,
      pacientes (
        id,
        cedula,
        nombres,
        apellidos
      ),
      laboratorios_externos (
        id,
        nombre,
        tiempo_sla_horas
      ),
      resultados (
        id,
        nombre_archivo,
        ruta_archivo,
        fecha_carga
      )
    `)
    .order('fecha_toma', { ascending: false });

  if (error) {
    throw new Error(error.message || 'No se pudieron listar las órdenes.');
  }

  return data ?? [];
}

export async function obtenerOrdenPorId(id: string) {
  const cleanId = id?.trim();
  if (!cleanId) {
    throw new Error('El identificador de la orden es obligatorio.');
  }

  const { data, error } = await supabase
    .from('ordenes_muestras')
    .select(`
      *,
      pacientes (*),
      laboratorios_externos (*),
      resultados (*)
    `)
    .eq('id', cleanId)
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo obtener la orden.');
  }

  return data;
}

export async function crearOrden(orden: NuevaOrden) {
  const codigoOrden = orden.codigo_orden?.trim() ?? '';
  const pacienteId = orden.paciente_id?.trim() ?? '';
  const tipoMuestra = orden.tipo_muestra?.trim() ?? '';
  const examenesSolicitados = orden.examenes_solicitados?.trim() ?? '';
  const labId = Number(orden.laboratorio_externo_id);

  if (!codigoOrden) {
    throw new Error('El código de orden es obligatorio.');
  }
  if (!pacienteId) {
    throw new Error('Debes seleccionar un paciente válido.');
  }
  if (!tipoMuestra) {
    throw new Error('El tipo de muestra es obligatorio.');
  }
  if (!examenesSolicitados) {
    throw new Error('Debes indicar los exámenes solicitados.');
  }
  if (!labId || Number.isNaN(labId)) {
    throw new Error('Selecciona un laboratorio externo válido.');
  }

  const tipoSolicitud =
    orden.tipo_solicitud === 'orden_medica' ? 'orden_medica' : 'particular';

  const payload: Record<string, unknown> = {
    codigo_orden: codigoOrden,
    paciente_id: pacienteId,
    medico_id: orden.medico_id?.trim() || null,
    laboratorio_externo_id: labId,
    tipo_muestra: tipoMuestra,
    examenes_solicitados: examenesSolicitados,
    tipo_solicitud: tipoSolicitud,
    medico_solicitante:
      tipoSolicitud === 'orden_medica'
        ? orden.medico_solicitante?.trim() || null
        : null,
    fecha_limite_sla: orden.fecha_limite_sla?.trim() || null,
  };

  if (orden.estado?.trim()) {
    payload.estado = orden.estado.trim();
  }
  if (orden.fecha_toma?.trim()) {
    payload.fecha_toma = orden.fecha_toma.trim();
  }
  if (orden.token_acceso_qr?.trim()) {
    payload.token_acceso_qr = orden.token_acceso_qr.trim();
  }

  const { data, error } = await supabase
    .from('ordenes_muestras')
    .insert([payload])
    .select()
    .single();

  if (error) {
    throw new Error(
      error.details
        ? `${error.message} (${error.details})`
        : error.message || 'Error al crear la orden en Supabase.'
    );
  }

  return data;
}

export async function actualizarEstadoOrden(id: string, estado: string) {
  const cleanId = id?.trim();
  if (!cleanId) {
    throw new Error('El identificador de la orden es obligatorio.');
  }

  const estadoLimpio = estado?.trim() ?? '';
  const estadoNormalizado =
    estadoLimpio === 'Resultado disponible' ? 'Resultado Recibido' : estadoLimpio;

  if (!ESTADOS_ORDEN_VALIDOS.includes(estadoNormalizado as EstadoOrden)) {
    throw new Error(
      `Estado de orden no válido: "${estado}". Permitidos: ${ESTADOS_ORDEN_VALIDOS.join(', ')}`
    );
  }

  const { data, error } = await supabase
    .from('ordenes_muestras')
    .update({ estado: estadoNormalizado })
    .eq('id', cleanId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo actualizar el estado de la orden.');
  }

  return data;
}