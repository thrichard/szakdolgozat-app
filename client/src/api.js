// Közös hálózati segédfüggvény az API-hívásokhoz.
// - Az API címe a VITE_API_URL környezeti változóval állítható (client/.env), alapértelmezés: http://localhost:5000
// - Lejárt vagy érvénytelen token esetén (401) kilépteti a felhasználót, és a bejelentkezési oldalra irányít.

export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

export function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('role');
  localStorage.removeItem('username');
}

export async function apiFetch(path, options = {}) {
  const response = await fetch(API_URL + path, options);

  const hadToken = !!localStorage.getItem('token');
  if (response.status === 401 && hadToken && !path.startsWith('/api/auth/login')) {
    logout();
    window.location.href = '/login?lejart=1';
  }
  return response;
}

// A JWT token tartalmának (payload) kiolvasása. A JWT base64url kódolást használ,
// ezért a '-' és '_' karaktereket vissza kell alakítani, mielőtt az atob() dekódolja.
export function tokenPayload(token = localStorage.getItem('token')) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

// A szerver hibaválaszából olvasható üzenet készítése
export function errorMessage(data, fallback) {
  return (data && (data.message || data.error)) || fallback;
}

export const NETWORK_ERROR = 'A szerver nem érhető el. Ellenőrizd, hogy fut-e a backend (server mappa: npm start).';
