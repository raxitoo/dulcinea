// La caja colombiana se identifica por la fecha de apertura. Guardamos siempre
// día civil + hora real donde existen, incluso para ventas previas al cambio.
export const corte='06:00'
export const desplazar=(dia,n)=>new Date(Date.parse(dia)+n*86400000).toISOString().slice(0,10)
export const diaCaja=(dia,hora)=>hora&&hora<corte?desplazar(dia,-1):dia
export function enJornada(fila){
 const day=diaCaja(fila.day,fila.clock)
 return day===fila.day?fila:{...fila,day,fechaReal:fila.day}
}

// Solo se interpolan alias internos. Sin hora (carga manual) manda la fecha elegida.
// Para listar una jornada se aprovechan los índices de día civil de ambas fechas.
export const enDiaSQL=(alias='')=>`((${alias}day=$1 AND (${alias}clock IS NULL OR ${alias}clock>='${corte}'))
 OR (${alias}day=$2 AND ${alias}clock<'${corte}'))`
export const diaSQL=(alias='')=>`CASE WHEN ${alias}clock<'${corte}'
 THEN to_char(${alias}day::date - 1,'YYYY-MM-DD') ELSE ${alias}day END`
