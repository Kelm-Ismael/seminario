// Tipo de la entidad AceptacionTerminos (tabla aceptaciones_terminos)
// Constancia de que el usuario aceptó los Términos y la Política de Privacidad (RN9).
export interface AceptacionTerminos {
  id_aceptacion: number;
  usuario_id: number;
  fecha_hora: Date;
  version_terminos: string;
  version_politica: string;
}
