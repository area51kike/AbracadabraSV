import { WHATSAPP } from '@/data/content.js'

// Abre WhatsApp con el mensaje listo. Devuelve false si falta configurar el número.
export function sendToWhatsApp(title, fields) {
  if (!WHATSAPP) return false
  const lines = Object.entries(fields)
    .filter(([, value]) => value)
    .map(([label, value]) => `${label}: ${value}`)
  const text = encodeURIComponent([title, ...lines].join('\n'))
  window.open(`https://wa.me/${WHATSAPP}?text=${text}`, '_blank', 'noopener')
  return true
}
