import React, { createContext, useContext, useEffect, useState } from "react";
import { apiRequest, getToken, setToken } from "../utils/api";
import { useLanguage } from "./LanguageContext";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { setLanguage } = useLanguage();

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    apiRequest("/profile")
      .then((res) => {
        setUser(res.user);
        if (res.user?.language) {
          setLanguage(res.user.language);
        }
      })
      .catch(() => {
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setToken(res.token);
    setUser(res.user);
    if (res.user?.language) setLanguage(res.user.language);
    return res.user;
  };

  const register = async (payload) => {
    const res = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    setToken(null);
    setUser(null);
  };

  const updatePreferences = async (prefs) => {
    const res = await apiRequest("/preferences", {
      method: "PUT",
      body: JSON.stringify(prefs),
    });
    setUser((prev) => (prev ? { ...prev, ...res } : prev));
    if (res.language) setLanguage(res.language);
    return res;
  };

  const updateProfile = async (profileData) => {
    const res = await apiRequest("/profile", {
      method: "PUT",
      body: JSON.stringify(profileData),
    });
    setUser(res.user);
    return res.user;
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, updatePreferences, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
