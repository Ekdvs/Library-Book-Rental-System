import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, unwrap } from "../lib/api.js";

const AuthContext = createContext(null);


const normalize = (u) => (u ? { ...u, id: u.id ?? u._id } : null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    api
      .get("/auth/me")
      .then((res) => setUser(normalize(unwrap(res).user)))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await api.post("/auth/login", { email, password });

    try {
      await api.post("/cart/merge");
    } catch {
      /* nothing to merge */
    }
    const u = normalize(unwrap(res).user);
    setUser(u);
    return u;
  }, []);


  const register = useCallback(
    async (name, email, password) => {
      await api.post("/auth/register", { name, email, password });
      return login(email, password);
    },
    [login]
  );

  const logout = useCallback(async () => {
    try {
      await api.get("/auth/logout");
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);