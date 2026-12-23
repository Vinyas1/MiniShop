
import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL || "/api/";

const api = axios.create({ baseURL });

const refreshClient = axios.create({ baseURL });

let refreshPromise = null;

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry
    ) {
      return Promise.reject(error);
    }

    const refreshToken = localStorage.getItem("refresh");

    if (!refreshToken) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = refreshClient
          .post("token/refresh/", {
            refresh: refreshToken
          })
          .then((response) => {
            localStorage.setItem(
              "access",
              response.data.access
            );

            if (response.data.refresh) {
              localStorage.setItem(
                "refresh",
                response.data.refresh
              );
            }

            return response.data.access;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      const newAccessToken = await refreshPromise;

      originalRequest.headers.Authorization =
        `Bearer ${newAccessToken}`;

      return api(originalRequest);
    } catch (refreshError) {
      localStorage.removeItem("access");
      localStorage.removeItem("refresh");

      return Promise.reject(refreshError);
    }
  }
);

export default api;
