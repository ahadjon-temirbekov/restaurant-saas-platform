import axios from 'axios';

const API = axios.create({
  baseURL: 'http://127.0.0.1:8000/api/v1/',
});

// 1. Request Interceptor: Har bir so'rovga access tokenni qo'shish
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 2. Response Interceptor: Token muddati tugasa, refresh orqali yangilash
API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Agar xatolik 401 (Unauthorized) bo'lsa va bu so'rov oldin takrorlanmagan bo'lsa
    if (error.response && error.response.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refresh_token');

        if (!refreshToken) {
          // Refresh token ham yo'q bo'lsa, login sahifasiga otamiz
          throw new Error("Refresh token mavjud emas");
        }

        // Refresh token yordamida yangi access token olish
        const response = await axios.post('http://127.0.0.1:8000/api/v1/auth/token/refresh/', {
          refresh: refreshToken,
        });

        const newAccessToken = response.data.access;

        // Yangi tokenni saqlaymiz
        localStorage.setItem('access_token', newAccessToken);

        // Xatolikka uchragan eski so'rovni yangi token bilan qaytadan yuboramiz
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return API(originalRequest);

      } catch (refreshError) {
        // Refresh token ham eskirgan yoki yaroqsiz bo'lsa, hammasini tozalab loginga otamiz
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default API;