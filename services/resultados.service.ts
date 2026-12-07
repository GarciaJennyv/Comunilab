import { supabase } from '@/lib/supabase/client';

const BUCKET_RESULTADOS = 'resultados-clinicos';

export async function listarResultadosPorOrden(ordenId: string) {
  const { data, error } = await supabase
    .from('resultados')
    .select('*')
    .eq('orden_id', ordenId)
    .order('fecha_carga', { ascending: false });

  if (error) throw error;
  return data;
}

export async function obtenerUrlResultado(rutaArchivo: string) {
  const { data, error } = await supabase.storage
    .from(BUCKET_RESULTADOS)
    .createSignedUrl(rutaArchivo, 60 * 60);

  if (error) throw error;
  return data.signedUrl;
}

export async function subirResultadoOrden(params: {
  ordenId: string;
  archivo: File;
  observaciones?: string;
  subidoPor?: string;
}) {
  const { ordenId, archivo, observaciones, subidoPor } = params;
  const nombreLimpio = archivo.name.replace(/\s+/g, '_');
  const rutaArchivo = `${ordenId}/${Date.now()}_${nombreLimpio}`;

  const { error: errorStorage } = await supabase.storage
    .from(BUCKET_RESULTADOS)
    .upload(rutaArchivo, archivo);

  if (errorStorage) throw errorStorage;

  const { data, error } = await supabase
    .from('resultados')
    .insert([
      {
        orden_id: ordenId,
        ruta_archivo: rutaArchivo,
        nombre_archivo: archivo.name,
        observaciones: observaciones ?? null,
        subido_por: subidoPor ?? null,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
}