import React, { useState, useEffect } from "react"; 
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Toaster, toast } from "react-hot-toast"; // 👈 IMPORTADO O TOAST AQUI
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Clientes from "./pages/Clientes";
import Produtos from "./pages/Produtos";
import Vendas from "./pages/Vendas";
import Financeiro from "./pages/Financeiro";
import Login from "./pages/Login";

// 🛡️ Componente de Guarda de Rotas embutido com tratamento visual de erro
function RotaProtegida({ children, cargosPermitidos }) {
  const { usuario, logado } = useAuth();

  useEffect(() => {
    if (logado && usuario && cargosPermitidos && !cargosPermitidos.includes(usuario.cargo)) {
      // ⚠️ Em vez de apenas console.warn, manda um Toast profissional de bloqueio
      toast.error(`Acesso negado! Seu cargo (${usuario.cargo}) não tem permissão para ver esta página.`);
    }
  }, [logado, usuario, cargosPermitidos]);

  if (!logado || !usuario) {
    return <Navigate to="/login" replace />;
  }

  if (cargosPermitidos && !cargosPermitidos.includes(usuario.cargo)) {
    return <Navigate to="/vendas" replace />; // Redireciona o vendedor direto para a tela de trabalho dele
  }

  return children;
}

function InnerApp() {
  const { logado, loading } = useAuth();
  const [sidebarColapsada, setSidebarColapsada] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-slate-200 font-semibold tracking-wide">
        <div className="flex flex-col items-center gap-3">
          <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <span>Carregando chaves de segurança...</span>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route path="/login" element={!logado ? <Login /> : <Navigate to="/" replace />} />

        <Route
          path="/*"
          element={
            logado ? (
              <div className="flex bg-gray-100 min-h-screen text-slate-800">
                <Sidebar colapsada={sidebarColapsada} setColapsada={setSidebarColapsada} />
                
                <main 
                  className="flex-1 p-8 min-w-0 transition-all duration-300 ease-in-out"
                  style={{ marginLeft: sidebarColapsada ? "80px" : "256px" }}
                >
                  <Routes>
                    <Route path="/" element={
                      <RotaProtegida cargosPermitidos={["ADMINISTRADOR", "GERENTE"]}>
                        <Dashboard />
                      </RotaProtegida>
                    } />
                    <Route path="/clientes" element={<Clientes />} />
                    <Route path="/produtos" element={<Produtos />} />
                    <Route path="/vendas" element={<Vendas />} />
                    <Route path="/financeiro" element={
                      <RotaProtegida cargosPermitidos={["ADMINISTRADOR", "GERENTE"]}>
                        <Financeiro />
                      </RotaProtegida>
                    } />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </main>
              </div>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
    </Router>
  );
}

export default function App() {
  return (
    <AuthProvider>
      {/* 🟢 O TOASTER INSTANCIADO NO TOPO DA APLICAÇÃO GERA COMPATIBILIDADE COM TODAS AS PÁGINAS */}
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 4000,
          className: "text-sm font-medium rounded-xl border border-gray-200 shadow-lg bg-white text-gray-800",
          success: {
            iconTheme: { primary: "#4f46e5", secondary: "#fff" }, // Roxo/Indigo combinando com seu layout
          },
          error: {
            iconTheme: { primary: "#ef4444", secondary: "#fff" },
          }
        }}
      />
      <InnerApp />
    </AuthProvider>
  );
}