import React, { useState } from 'react';
import { Lock, User, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext'; // 👈 Contexto global importado com sucesso

export default function Login() {
  const { login } = useAuth(); // 👈 Puxando a função de login real do cérebro da aplicação

  // Estados para capturar os dados do formulário
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  // Estados visuais de controle da UI
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErro(false);

    // 🚀 EXECUTA A REQUISIÇÃO REAL VIA AXIOS CONTRA O BACK-END
    const resultado = await login(username, password);
    
    if (resultado.sucesso) {
      // Como o App.jsx monitora o estado global, o React vai detectar que 'logado' virou true 
      // e vai mudar a tela automaticamente para o Dashboard, sem precisar forçar recarregamento.
      console.log('Usuário autenticado com sucesso no Voyzer ERP!');
    } else {
      // Se o banco recusar a senha ou o usuário não existir, interrompe o loading e mostra o card vermelho
      setLoading(false);
      setErro(true);
    }
  };

  return (
    <div className="min-h-screen w-screen flex items-center justify-center bg-slate-900 text-slate-100 p-4 select-none">
      <div className="w-full max-w-md bg-slate-800 rounded-2xl shadow-2xl border border-slate-700/50 p-8 transform transition-all">
        
        {/* Cabeçalho do Card */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-indigo-600/10 text-indigo-500 mb-4 border border-indigo-500/20">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Voyzer ERP</h1>
          <p className="text-sm text-slate-400 mt-1">Insira suas credenciais para acessar o painel</p>
        </div>

        {/* Alerta de Erro Visual Dinâmico */}
        {erro && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center">
            Usuário ou senha incorretos. Tente novamente.
          </div>
        )}

        {/* Formulário */}
        <form onSubmit={handleLogin} className="space-y-5">
          
          {/* Campo de Usuário */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Usuário / Operador
            </label>
            <div className="relative group">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500 group-focus-within:text-indigo-500 transition-colors">
                <User className="w-5 h-5" />
              </span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ex: adm_sistema"
                disabled={loading}
                className="w-full pl-11 pr-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-sm placeholder-slate-500 text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all disabled:opacity-50"
              />
            </div>
          </div>

          {/* Campo de Senha */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Senha de Acesso
            </label>
            <div className="relative group">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500 group-focus-within:text-indigo-500 transition-colors">
                <Lock className="w-5 h-5" />
              </span>
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={loading}
                className="w-full pl-11 pr-12 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-sm placeholder-slate-500 text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all disabled:opacity-50"
              />
              <button
                type="button"
                disabled={loading}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-500 hover:text-slate-300 transition-colors disabled:opacity-50"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Botão de Enviar */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3.5 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/20 hover:shadow-indigo-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-8"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Autenticando...
              </>
            ) : (
              "Entrar no Sistema"
            )}
          </button>

        </form>

        {/* Rodapé */}
        <div className="mt-8 pt-6 border-t border-slate-700/40 text-center">
          <p className="text-xs text-slate-500 tracking-wide">
            Ambiente Local Offline • Rede Segura
          </p>
        </div>

      </div>
    </div>
  );
}