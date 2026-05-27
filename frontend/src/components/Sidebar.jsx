import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Users, ShoppingCart, Package, DollarSign, LogOut,
  ChevronLeft, ChevronRight 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ colapsada, setColapsada }) {
  const { usuario, logout } = useAuth();
  const location = useLocation();

  const linkAtivo = (path) => location.pathname === path ? "bg-indigo-600 text-white" : "text-slate-300 hover:bg-slate-700/50 hover:text-white";

  return (
    <aside 
      /* 🟢 O segredo está no 'overflow-hidden' para segurar o texto dentro do container durante a animação */
      className={`h-screen bg-slate-800 border-r border-slate-700/50 flex flex-col justify-between fixed left-0 top-0 text-slate-100 select-none transition-all duration-300 ease-in-out z-50 overflow-hidden ${colapsada ? 'p-4' : 'p-6'}`}
      style={{ width: colapsada ? "80px" : "256px" }}
    >
      
      <div className="space-y-8">
        {/* Identificação do ERP + Botão Toggle */}
        <div className="flex items-center justify-between relative min-h-[40px]">
          {/* O texto do cabeçalho ganha um efeito de opacidade condicionado ao tamanho */}
          <div className={`transition-all duration-200 whitespace-nowrap ${colapsada ? 'opacity-0 pointer-events-none w-0' : 'opacity-100 w-auto'}`}>
            <h2 className="text-xl font-bold tracking-wider text-white">Voyzer ERP</h2>
            <p className="text-xs text-indigo-400 font-medium mt-1 uppercase tracking-widest truncate max-w-[150px]">
              Op: {usuario?.username}
            </p>
          </div>

          {/* Botão de Expandir/Recolher */}
          <button
            onClick={() => setColapsada(!colapsada)}
            className={`p-2 rounded-xl bg-slate-700/50 border border-slate-600/50 text-slate-300 hover:text-white hover:bg-indigo-600/80 transition-all duration-200 shrink-0
              ${colapsada ? 'w-full flex items-center justify-center' : ''}`}
            title={colapsada ? "Expandir Menu" : "Recolher Menu"}
          >
            {colapsada ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </button>
        </div>

        {/* Links do Menu */}
        <nav className="space-y-2">
          
          {/* 🛡️ Dashboard */}
          {(usuario?.cargo === "ADMINISTRADOR" || usuario?.cargo === "GERENTE") && (
            <Link to="/" className={`flex items-center py-3 rounded-xl text-sm font-medium transition-all ${linkAtivo('/')} ${colapsada ? 'justify-center px-0' : 'gap-3 px-4'}`} title="Dashboard">
              <LayoutDashboard className="w-5 h-5 min-w-[20px] shrink-0" />
              <span className={`transition-all duration-200 whitespace-nowrap overflow-hidden ${colapsada ? 'opacity-0 w-0' : 'opacity-100 w-auto'}`}>
                Dashboard
              </span>
            </Link>
          )}

          {/* Clientes */}
          <Link to="/clientes" className={`flex items-center py-3 rounded-xl text-sm font-medium transition-all ${linkAtivo('/clientes')} ${colapsada ? 'justify-center px-0' : 'gap-3 px-4'}`} title="Clientes">
            <Users className="w-5 h-5 min-w-[20px] shrink-0" />
            <span className={`transition-all duration-200 whitespace-nowrap overflow-hidden ${colapsada ? 'opacity-0 w-0' : 'opacity-100 w-auto'}`}>
              Clientes
            </span>
          </Link>

          {/* Produtos */}
          <Link to="/produtos" className={`flex items-center py-3 rounded-xl text-sm font-medium transition-all ${linkAtivo('/produtos')} ${colapsada ? 'justify-center px-0' : 'gap-3 px-4'}`} title="Produtos">
            <Package className="w-5 h-5 min-w-[20px] shrink-0" />
            <span className={`transition-all duration-200 whitespace-nowrap overflow-hidden ${colapsada ? 'opacity-0 w-0' : 'opacity-100 w-auto'}`}>
              Produtos
            </span>
          </Link>

          {/* Vendas */}
          <Link to="/vendas" className={`flex items-center py-3 rounded-xl text-sm font-medium transition-all ${linkAtivo('/vendas')} ${colapsada ? 'justify-center px-0' : 'gap-3 px-4'}`} title="Ponto de Venda (PDV)">
            <ShoppingCart className="w-5 h-5 min-w-[20px] shrink-0" />
            <span className={`transition-all duration-200 whitespace-nowrap overflow-hidden ${colapsada ? 'opacity-0 w-0' : 'opacity-100 w-auto'}`}>
              Ponto de Venda (PDV)
            </span>
          </Link>

          {/* 🛡️ Financeiro */}
          {(usuario?.cargo === "ADMINISTRADOR" || usuario?.cargo === "GERENTE") && (
            <Link to="/financeiro" className={`flex items-center py-3 rounded-xl text-sm font-medium transition-all ${linkAtivo('/financeiro')} ${colapsada ? 'justify-center px-0' : 'gap-3 px-4'}`} title="Financeiro">
              <DollarSign className="w-5 h-5 min-w-[20px] shrink-0" />
              <span className={`transition-all duration-200 whitespace-nowrap overflow-hidden ${colapsada ? 'opacity-0 w-0' : 'opacity-100 w-auto'}`}>
                Financeiro
              </span>
            </Link>
          )}

        </nav>
      </div>

      {/* Botão de Logout de segurança */}
      <button
        onClick={logout}
        className={`flex items-center py-3 w-full rounded-xl text-sm font-medium text-red-400 hover:bg-red-500/10 transition-all border border-transparent hover:border-red-500/20 shrink-0 ${colapsada ? 'justify-center px-0' : 'gap-3 px-4'}`}
        title="Sair do Sistema"
      >
        <LogOut className="w-5 h-5 min-w-[20px] shrink-0" />
        <span className={`transition-all duration-200 whitespace-nowrap overflow-hidden ${colapsada ? 'opacity-0 w-0' : 'opacity-100 w-auto'}`}>
          Sair do Sistema
        </span>
      </button>

    </aside>
  );
}