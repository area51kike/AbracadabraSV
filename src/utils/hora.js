// Cada media hora, de 7:00 a. m. a 11:00 p. m.
export const HORAS = Array.from({ length: 33 }, (_, i) => {
  const h = String(7 + Math.floor(i / 2)).padStart(2, '0')
  return `${h}:${i % 2 ? '30' : '00'}`
})

// "16:30" -> "4:30 p. m."
export function hora12(hora) {
  if (!hora) return ''
  const [h, m] = hora.split(':').map(Number)
  const resto = String(m).padStart(2, '0')
  return `${h % 12 || 12}:${resto} ${h < 12 ? 'a. m.' : 'p. m.'}`
}
