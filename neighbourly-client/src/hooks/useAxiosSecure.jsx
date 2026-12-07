import axios from "axios";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import useAuth from "./useAuth";
import { getStoredToken, setStoredToken } from "../utils/tokenStorage";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";

export const axiosSecure = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

// Request interceptor to attach access token
axiosSecure.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

const useAxiosSecure = () => {
  const { logOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const responseInterceptor = axiosSecure.interceptors.response.use(
      (res) => res,
      async (error) => {
        const originalRequest = error.config;

        // If error is 401 Unauthorized and not already retried
        if (
          error.response?.status === 401 &&
          originalRequest &&
          !originalRequest._retry &&
          !originalRequest.url?.includes("/auth/login") &&
          !originalRequest.url?.includes("/auth/refresh")
        ) {
          originalRequest._retry = true;

          try {
            // Attempt to refresh access token
            const { data } = await axios.post(
              `${API_URL}/auth/refresh`,
              {},
              { withCredentials: true }
            );

            if (data?.accessToken) {
              setStoredToken(data.accessToken);
              originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
              return axiosSecure(originalRequest);
            }
          } catch (refreshError) {
            // Refresh token expired or revoked
            await logOut();
            navigate("/login");
            return Promise.reject(refreshError);
          }
        }

        if (error.response?.status === 403) {
          // Forbidden
          console.warn("403 Forbidden Access");
        }

        return Promise.reject(error);
      }
    );

    return () => {
      axiosSecure.interceptors.response.eject(responseInterceptor);
    };
  }, [logOut, navigate]);

  return axiosSecure;
};

export default useAxiosSecure;
