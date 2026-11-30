import { supabase } from '@/lib/supabase/client';

export interface NuevoPaciente {
  cedula: string;
  codigo_paciente?: string;
  codigo_anonimizado?: string;
  nombres: string;
  apellidos: string;
  fecha_nacimiento?: string;
  telefono?: string;
  correo?: string;
  perfil_id?: string;
}

export async function listarPacientes() {
  const { data, error } = await supabase
    .from('pacientes')
    .select('*')
    .order('creado_en', { ascending: false });

  if (error) throw error;
  return data;
}

export async function buscarPacientePorCedula(cedula: string) {
  const { data, error } = await supabase
    .from('pacientes')
    .select('*')
    .eq('cedula', cedula)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function crearPaciente(paciente: NuevoPaciente) {
  const codigoAnonimizado =
    paciente.codigo_anonimizado?.trim() ||
    paciente.codigo_paciente?.trim() ||
    null;

  const payload = {
    cedula: paciente.cedula.trim(),
    codigo_anonimizado: codigoAnonimizado,
    nombres: paciente.nombres.trim(),
    apellidos: paciente.apellidos.trim(),
    fecha_nacimiento: paciente.fecha_nacimiento?.trim() || null,
    telefono: paciente.telefono?.trim() || null,
    correo: paciente.correo?.trim() || null,
    perfil_id: paciente.perfil_id?.trim() || null,
  };

  const { data, error } = await supabase
    .from('pacientes')
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return data;
}