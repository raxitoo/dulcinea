// En Colombia, la caja se identifica por su fecha de apertura. El reloj civil
// siempre se conserva, aun si la administración cerró antes de las seis.
export const corte='06:00'
export const desplazar=(dia,n)=>new Date(Date.parse(dia)+n*86400000).toISOString().slice(0,10)
export const diaCaja=(dia,hora)=>hora&&hora<corte?desplazar(dia,-1):dia

// Una sola transición por intervalo natural. Cuando el reloj alcanza las seis
// la jornada adelantada ya es la normal y la fecha no avanza por segunda vez.
export async function turno(q,instante){
 const day=instante.slice(0,10),clock=instante.slice(11,16)
 const normal=diaCaja(day,clock)
 const [cierre]=await q('SELECT fecha,clock FROM cierres_caja WHERE day=$1',normal)
 return {day,clock,jornada:cierre?desplazar(normal,1):normal,adelantada:!!cierre}
}

export function enJornada({jornada,...fila}){
 const day=jornada??diaCaja(fila.day,fila.clock)
 return day===fila.day?fila:{...fila,day,fechaReal:fila.day}
}

// Solo se interpolan alias internos. Las altas sin hora conservan la fecha
// elegida. El historial usa los índices de los dos días civiles de la caja.
export const enDiaSQL=(a='')=>`(${a}jornada=$1 OR (${a}jornada IS NULL AND (
 (${a}day=$1 AND (${a}clock IS NULL OR ${a}clock>='${corte}'))
 OR (${a}day=$2 AND ${a}clock<'${corte}'))))`
export const diaSQL=(a='')=>`COALESCE(${a}jornada,CASE WHEN ${a}clock<'${corte}'
 THEN to_char(${a}day::date - 1,'YYYY-MM-DD') ELSE ${a}day END)`
