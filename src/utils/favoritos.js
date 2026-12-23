const CLAVE = 'favoritos'

export function leerFavoritos() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE)) || []
  } catch {
    return []
  }
}

export function guardarFavoritos(ids) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(ids))
  } catch {
    // sin almacenamiento disponible
  }
}
