// Cliente HTTP: agrega el token, convierte a JSON y traduce los errores de la API.

const BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';
const STORAGE_KEY = 'zukedev.session';

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message || 'Ocurrió un error inesperado');
    this.status = status;
    this.code = body?.error || 'ERROR';
    this.fields = body?.fields || [];
  }
}

// ---------- Sesión guardada en el navegador ----------
export function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || null;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // sin localStorage la sesión dura solo mientras la página esté abierta
  }
}

let currentToken = loadSession()?.token || null;
let onUnauthorized = null;

export function setToken(token) {
  currentToken = token;
}

/** El contexto de sesión registra aquí qué hacer cuando la API responde 401. */
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

/**
 * Hace una petición a la API.
 * @param {string} path ruta sin el prefijo, por ejemplo "/posts"
 * @param {{method?: string, body?: any, form?: FormData, auth?: boolean}} options
 */
export async function request(path, { method = 'GET', body, form, auth = true } = {}) {
  const headers = {};
  let payload;
  if (auth && currentToken) headers.Authorization = `Bearer ${currentToken}`;
  if (form) {
    payload = form;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(BASE_URL + path, { method, headers, body: payload });
  } catch {
    throw new ApiError(0, {
      error: 'NETWORK',
      message: 'No se pudo conectar con la API. Revisa que esté encendida en el puerto 8000.',
    });
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new ApiError(response.status, data);
    if (response.status === 401 && auth && currentToken && onUnauthorized) onUnauthorized(error);
    throw error;
  }
  return data;
}
