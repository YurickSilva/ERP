import axios from "axios";

const api = axios.create({
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  async (config) => {
    // 1. Injeta de forma inteligente a URL base dinâmica do config.json
    if (!config.baseURL && !config.url.startsWith("http")) {
      try {
        const respostaConfig = await fetch("/config.json");
        const dadosConfig = await respostaConfig.json();
        config.baseURL = dadosConfig.API_URL || "http://127.0.0.1:8000";
      } catch (err) {
        config.baseURL = "http://127.0.0.1:8000";
      }
    }

    // 2. 🔐 INJETA O TOKEN DE AUTENTICAÇÃO AUTOMATICAMENTE
    const token = localStorage.getItem("token"); // Ajuste a chave se usar outro nome (ex: "token_erp")
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;