import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loadSession, saveSession, setToken, setUnauthorizedHandler } from '../api/client';
import * as api from '../api/endpoints';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession); // { token, user, expiresAt }
  const [notice, setNotice] = useState('');

  const logout = useCallback((message = '') => {
    setToken(null);
    saveSession(null);
    setSession(null);
    setNotice(message);
  }, []);

  // Si la API responde 401 (token vencido o inválido), se cierra la sesión
  useEffect(() => {
    setUnauthorizedHandler(() => logout('Tu sesión expiró. Inicia sesión de nuevo.'));
  }, [logout]);

  // También se cierra sola cuando pasa la hora del token
  useEffect(() => {
    if (!session?.expiresAt) return undefined;
    const ms = session.expiresAt - Date.now();
    if (ms <= 0) {
      logout('Tu sesión expiró. Inicia sesión de nuevo.');
      return undefined;
    }
    const timer = setTimeout(() => logout('Tu sesión expiró. Inicia sesión de nuevo.'), ms);
    return () => clearTimeout(timer);
  }, [session, logout]);

  const login = useCallback(async (email, password) => {
    const data = await api.login(email, password);
    if (data.user.role !== 'admin') {
      throw new Error('Esta cuenta es de lector. El CMS es solo para el administrador.');
    }
    const next = { token: data.token, user: data.user, expiresAt: Date.now() + data.expiresIn * 1000 };
    setToken(next.token);
    saveSession(next);
    setSession(next);
    setNotice('');
    return next.user;
  }, []);

  // Al cambiar la contraseña la API devuelve un token nuevo (el anterior deja de servir): se guarda para no cerrar la sesión
  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const data = await api.changePassword(currentPassword, newPassword);
    const next = { token: data.token, user: data.user, expiresAt: Date.now() + data.expiresIn * 1000 };
    setToken(next.token);
    saveSession(next);
    setSession(next);
  }, []);

  const value = useMemo(
    () => ({ user: session?.user || null, login, logout, changePassword, notice }),
    [session, login, logout, changePassword, notice],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
