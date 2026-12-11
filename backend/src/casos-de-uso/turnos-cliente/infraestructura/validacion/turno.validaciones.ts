// La peluquería trabaja en hora de Argentina (UTC-3, sin horario de verano).
// El front manda la fecha ("2026-12-17") y la hora ("16:00") tal como las ve el
// cliente; acá se arma el instante exacto con la zona -03:00 para que en la base
// (TIMESTAMPTZ) quede bien guardado, sin importar la zona del servidor.
export const ZONA_ARGENTINA = "-03:00";
export const ZONA_NOMBRE = "America/Argentina/Buenos_Aires";

const REGEX_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const REGEX_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export const esFechaValida = (fecha: unknown): fecha is string => {
  if (typeof fecha !== "string" || !REGEX_FECHA.test(fecha)) return false;
  const [a, m, d] = fecha.split("-").map(Number) as [number, number, number];
  const prueba = new Date(Date.UTC(a, m - 1, d));
  return prueba.getUTCFullYear() === a && prueba.getUTCMonth() === m - 1 && prueba.getUTCDate() === d;
};

export const esHoraValida = (hora: unknown): hora is string =>
  typeof hora === "string" && REGEX_HORA.test(hora);

export const esIdValido = (id: unknown): id is number =>
  Number.isInteger(id) && (id as number) > 0;

// Instante (Date) de una fecha + hora de Argentina
export const instanteArgentina = (fecha: string, hora: string) =>
  new Date(`${fecha}T${hora}:00${ZONA_ARGENTINA}`);

// 0 = domingo ... 6 = sábado (igual que horarios_empleados.dia_semana)
export const diaDeLaSemana = (fecha: string) => {
  const [a, m, d] = fecha.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
};

// "09:30:00" o "09:30" → minutos desde las 00:00
export const aMinutos = (hora: string) => {
  const [h, m] = hora.split(":").map(Number) as [number, number];
  return h * 60 + m;
};

export const aHora = (minutos: number) =>
  `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;

// Solo se puede reservar hasta 60 días hacia adelante
export const DIAS_MAXIMOS_ANTICIPACION = 60;
