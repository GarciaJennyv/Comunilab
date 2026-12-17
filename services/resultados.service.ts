import { supabase } from '@/lib/supabase/client';

const BUCKET_RESULTADOS = 'resultados-clinicos';

function sanitizarNombreArchivo(nombre: string): string {
  const limpio = nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_');

  return limpio || 'archivo';
}

export async function listarResultadosPorOrden(ordenId: string) {
  const cleanOrdenId = ordenId?.trim();
  if (!cleanOrdenId) {
    throw new Error('El identificador de la orden es obligatorio.');
  }

  const { data, error } = await supabase
    .from('resultados')
    .select('*')
    .eq('orden_id', cleanOrdenId)
    .order('fecha_carga', { ascending: false });

  if (error) {
    throw new Error(
      error.details
        ? `${error.message} (${error.details})`
        : error.message || 'No se pudieron listar los resultados.'
    );
  }

  return data ?? [];
}

export async function obtenerUrlResultado(rutaArchivo: string) {
  const cleanRuta = rutaArchivo?.trim();
  if (!cleanRuta) {
    throw new Error('La ruta del archivo es obligatoria.');
  }

  const { data, error } = await supabase.storage
    .from(BUCKET_RESULTADOS)
    .createSignedUrl(cleanRuta, 60 * 60);

  if (error) {
    throw new Error(
      error.message || 'No se pudo generar el enlace de descarga del resultado.'
    );
  }

  return data.signedUrl;
}

export async function subirResultadoOrden(params: {
  ordenId: string;
  archivo: File;
  observaciones?: string;
  subidoPor?: string;
}) {
  const { ordenId, archivo, observaciones, subidoPor } = params;

  const cleanOrdenId = ordenId?.trim();
  if (!cleanOrdenId) {
    throw new Error('El identificador de la orden es obligatorio.');
  }
  if (!archivo) {
    throw new Error('Debes seleccionar un archivo.');
  }

  const nombreSanitizado = sanitizarNombreArchivo(archivo.name);
  const rutaArchivo = `${cleanOrdenId}/${Date.now()}_${nombreSanitizado}`;

  const { error: errorStorage } = await supabase.storage
    .from(BUCKET_RESULTADOS)
    .upload(rutaArchivo, archivo, {
      contentType: archivo.type || 'application/octet-stream',
      upsert: false,
    });

  if (errorStorage) {
    throw new Error(
      errorStorage.message || 'Error al subir el archivo al almacenamiento.'
    );
  }

  const { data, error } = await supabase
    .from('resultados')
    .insert([
      {
        orden_id: cleanOrdenId,
        ruta_archivo: rutaArchivo,
        nombre_archivo: archivo.name,
        observaciones: observaciones?.trim() || null,
        subido_por: subidoPor?.trim() || null,
      },
    ])
    .select()
    .single();

  if (error) {
    throw new Error(
      error.details
        ? `${error.message} (${error.details})`
        : error.message || 'Error al guardar el registro del resultado.'
    );
  }

  return data;
}