import { createContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RouteNames } from '../constants';
import KorisniciService from '../services/korisnici/KorisniciService';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authUser, setAuthUser] = useState({});
  const [spremno, setSpremno] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let aktivan = true;

    async function provjeriSesiju() {
      try {
        const odgovor = await KorisniciService.trenutni();

        if (aktivan && odgovor?.success) {
          setAuthUser(odgovor.data);
          setIsLoggedIn(true);
        }
      } catch {
        if (aktivan) {
          setAuthUser({});
          setIsLoggedIn(false);
        }
      } finally {
        if (aktivan) setSpremno(true);
      }
    }

    provjeriSesiju();

    return () => {
      aktivan = false;
    };
  }, []);

  async function login(email, lozinka) {
    const odgovor = await KorisniciService.prijava(email, lozinka);

    if (!odgovor?.success) {
      setAuthUser({});
      setIsLoggedIn(false);
      return {
        success: false,
        message: odgovor?.message || 'Email i lozinka ne odgovaraju',
      };
    }

    setAuthUser(odgovor.data);
    setIsLoggedIn(true);

    return { success: true, korisnik: odgovor.data };
  }

  async function logout() {
    try {
      await KorisniciService.odjava();
    } finally {
      setAuthUser({});
      setIsLoggedIn(false);
      navigate(RouteNames.HOME);
    }
  }

  const value = {
    isLoggedIn,
    authUser,
    spremno,
    isAdmin: authUser?.uloga === 'admin',
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
