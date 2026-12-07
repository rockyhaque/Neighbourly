import PropTypes from "prop-types";
import { createContext, useEffect, useState, useCallback } from "react";
import axios from "axios";
import { getStoredToken, setStoredToken } from "../utils/tokenStorage";

export const AuthContext = createContext(null);

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("neighbourly_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  // Helper to persist user state
  const saveUserState = (userData) => {
    if (userData) {
      setUser(userData);
      localStorage.setItem("neighbourly_user", JSON.stringify(userData));
    } else {
      setUser(null);
      localStorage.removeItem("neighbourly_user");
    }
  };

  // Register user
  const createUser = async (email, password, name = "", photo = "") => {
    setLoading(true);
    try {
      const { data } = await axios.post(
        `${API_URL}/auth/register`,
        { email, password, name, photo, role: "resident" },
        { withCredentials: true }
      );

      if (data.accessToken) {
        setStoredToken(data.accessToken);
      }
      if (data.user) {
        saveUserState(data.user);
      }
      return data;
    } finally {
      setLoading(false);
    }
  };

  // Login user
  const signIn = async (email, password) => {
    setLoading(true);
    try {
      const { data } = await axios.post(
        `${API_URL}/auth/login`,
        { email, password },
        { withCredentials: true }
      );

      if (data.accessToken) {
        setStoredToken(data.accessToken);
      }
      if (data.user) {
        saveUserState(data.user);
      }
      return data;
    } finally {
      setLoading(false);
    }
  };

  // Logout user
  const logOut = useCallback(async () => {
    setLoading(true);
    try {
      await axios.post(
        `${API_URL}/auth/logout`,
        {},
        { withCredentials: true }
      );
    } catch (err) {
      console.warn("Logout request failed:", err.message);
    } finally {
      setStoredToken(null);
      saveUserState(null);
      setLoading(false);
    }
  }, []);

  // Update profile
  const updateUserProfile = async (name, photo) => {
    const token = getStoredToken();
    try {
      const { data } = await axios.put(
        `${API_URL}/user/profile`,
        { displayName: name, photoURL: photo },
        {
          withCredentials: true,
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );

      if (data?.user) {
        saveUserState(data.user);
      } else if (user) {
        const updated = {
          ...user,
          name,
          displayName: name,
          photo,
          photoURL: photo,
        };
        saveUserState(updated);
      }
      return data;
    } catch (err) {
      // Fallback local update
      if (user) {
        const updated = {
          ...user,
          name,
          displayName: name,
          photo,
          photoURL: photo,
        };
        saveUserState(updated);
      }
      throw err;
    }
  };

  // Reset password placeholder
  const resetPassword = async (email) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          message: `Password reset instructions sent to ${email}`,
        });
      }, 500);
    });
  };

  // Restore authenticated session on initial mount
  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      const token = getStoredToken();

      // If we have a token, check /auth/me
      if (token) {
        try {
          const { data } = await axios.get(`${API_URL}/auth/me`, {
            withCredentials: true,
            headers: { Authorization: `Bearer ${token}` },
          });

          if (isMounted && data?.user) {
            saveUserState(data.user);
            setLoading(false);
            return;
          }
        } catch {
          // Token may have expired, try refresh below
        }
      }

      // Try refreshing token from HTTP-only cookie
      try {
        const { data } = await axios.post(
          `${API_URL}/auth/refresh`,
          {},
          { withCredentials: true }
        );

        if (isMounted) {
          if (data?.accessToken) {
            setStoredToken(data.accessToken);
          }
          if (data?.user) {
            saveUserState(data.user);
          }
        }
      } catch {
        if (isMounted) {
          setStoredToken(null);
          saveUserState(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const authInfo = {
    user,
    loading,
    setLoading,
    createUser,
    signIn,
    logOut,
    updateUserProfile,
    resetPassword,
  };

  return (
    <AuthContext.Provider value={authInfo}>{children}</AuthContext.Provider>
  );
};

AuthProvider.propTypes = {
  children: PropTypes.node,
};

export default AuthProvider;
