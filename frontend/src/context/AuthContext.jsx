import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api'; // 👈 Importa a nossa instância do Axios configurada dinamicamente

const AuthContext = createContext({});

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [apiUrl, setApiUrl] = useState("http://127.0.0.1:8000");

  useEffect(() => {
    async function inicializarSeguranca() {
      try {
        // Carrega as configurações para disponibilizar no estado se outras páginas precisarem
        const respostaConfig = await fetch('/config.json');
        const dadosConfig = await respostaConfig.json();
        
        if (dadosConfig.API_URL) {
          setApiUrl(dadosConfig.API_URL);
        }
      } catch (err) {
        console.error("Não foi possível ler o arquivo config.json no AuthContext.", err);
      }

      // Recupera as credenciais e token do LocalStorage
      const tokenSalvo = localStorage.getItem('@VoyzerERP:token');
      const cargoSalvo = localStorage.getItem('@VoyzerERP:cargo');
      const usernameSalvo = localStorage.getItem('@VoyzerERP:username');

      if (tokenSalvo && cargoSalvo && usernameSalvo) {
        setUsuario({ username: usernameSalvo, cargo: cargoSalvo, token: tokenSalvo });
        // Aplica o Token direto na nossa instância personalizada
        api.defaults.headers.common['Authorization'] = `Bearer ${tokenSalvo}`;
      }
      
      setLoading(false);
    }

    inicializarSeguranca();
  }, []);

  // Função responsável por autenticar o operador
  const login = async (username, password) => {
    try {
      // 🚀 AGORA BATE USANDO A INSTÂNCIA 'api' QUE GERENCIA O IP DINÂMICO SOZINHA
      const resposta = await api.post('/auth/login', {
        username: username,
        password: password
      });

      const { access_token, cargo, username: userRetornado } = resposta.data;

      setUsuario({ username: userRetornado, cargo, token: access_token });
      
      // injeta o token Bearer na nossa instância do Axios
      api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;

      localStorage.setItem('@VoyzerERP:token', access_token);
      localStorage.setItem('@VoyzerERP:cargo', cargo);
      localStorage.setItem('@VoyzerERP:username', userRetornado);

      return { sucesso: true };
    } catch (error) {
      console.error("Erro na requisição de login:", error);
      return { 
        sucesso: false, 
        mensagem: error.response?.data?.detail || "Usuário/Senha inválidos ou servidor offline." 
      };
    }
  };

  const logout = () => {
    setUsuario(null);
    delete api.defaults.headers.common['Authorization']; // Remove da nossa instância customizada
    localStorage.clear();
  };

  return (
    <AuthContext.Provider value={{ logado: !!usuario, usuario, login, logout, loading, apiUrl }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}