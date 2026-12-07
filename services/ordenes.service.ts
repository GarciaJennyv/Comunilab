import { supabase } from '@/lib/supabase/client';

export interface NuevaOrden {
  codigo_orden: string;
  paciente_id: string;
  medico_id?: string;
  laboratorio_externo_id: number | string;
  tipo_muestra: string;
  examenes_solicitados: string;
  tipo_solicitud?: 'orden_medica' | 'particular' | string;
  medico_solicitante?: string;
  estado?: string;
  fecha_toma?: string;
  fecha_limite_sla?: string;
  token_acceso_qr?: string;
}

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

  if (error) throw error;
  return data;
}


export async function obtenerOrdenPorId(id: string) {
  const { data, error } = await supabase
    .from('ordenes_muestras')
    .select(`
      *,
      pacientes (*),
      laboratorios_externos (*),
      resultados (*)
    `)
    .eq('id', id)
    .single();

  if (error) throw error;
  return data;
}

export async function crearOrden(orden: NuevaOrden) {
  const labId = Number(orden.laboratorio_externo_id);
  if (!labId || Number.isNaN(labId)) {
    throw new Error('Selecciona un laboratorio externo válido.');
  }

  const tipoSolicitud =
    orden.tipo_solicitud === 'orden_medica' ? 'orden_medica' : 'particular';

  const payload: Record<string, unknown> = {
    codigo_orden: orden.codigo_orden.trim(),
    paciente_id: orden.paciente_id.trim(),
    medico_id: orden.medico_id?.trim() || null,
    laboratorio_externo_id: labId,
    tipo_muestra: orden.tipo_muestra.trim(),
    examenes_solicitados: orden.examenes_solicitados.trim(),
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

  if (error) throw error;
  return data;
}


 const ESTADOS_ORDEN_VALIDOS = [
  'Tomada',
  'Enviada a Lab',
  'Resultado Recibido',
  'Entregado',
] as const;

export type EstadoOrden = (typeof ESTADOS_ORDEN_VALIDOS)[number];

export async function actualizarEstadoOrden(id: string, estado: string) {
  const estadoNormalizado =
    estado === 'Resultado disponible' ? 'Resultado Recibido' : estado.trim();

  if (!ESTADOS_ORDEN_VALIDOS.includes(estadoNormalizado as EstadoOrden)) {
    throw new Error(
      `Estado de orden no válido: "${estado}". Permitidos: ${ESTADOS_ORDEN_VALIDOS.join(', ')}`
    );
  }

  const { data, error } = await supabase
    .from('ordenes_muestras')
    .update({ estado: estadoNormalizado })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}