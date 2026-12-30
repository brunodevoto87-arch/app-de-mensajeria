    import { createContext, useContext, useEffect, useState } from "react";
    import { apiFetch } from "../api/client";

const AuthContext = createContext(null);

    export function AuthProvider({ children }) {
      const [user, setUser] = useState(null);
      const [loading, setLoading] = useState(true);

      useEffect(() => {
        let active = true;

        apiFetch("/api/auth/me")
          .then((data) => {
            if (active) setUser(data.user);
          })
          .catch(() => {
            if (active) setUser(null);
          })
          .finally(() => {
            if (active) setLoading(false);
          });

        return () => {
          active = false;
        };
      }, []);

      async function login(credentials) {
        const data = await apiFetch("/api/auth/login", {
          method: "POST",
          body: credentials,
        });
        setUser(data.user);
      }

      async function register(payload) {
        const data = await apiFetch("/api/auth/register", {
          method: "POST",
          body: payload,
        });
        setUser(data.user);
        return data.user;
      }

      async function logout() {
        await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
        setUser(null);
      }

      return (
        <AuthContext.Provider value={{ user, loading, login, register, logout }}>
          {children}
        </AuthContext.Provider>
      );
    }

    // Keep the hook with its context provider; this export is not a component.
    // eslint-disable-next-line react-refresh/only-export-components
    export function useAuth() {
      const ctx = useContext(AuthContext);
      if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
      return ctx;
    }