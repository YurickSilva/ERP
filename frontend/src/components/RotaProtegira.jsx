import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RotaProtegida({ children, cargosPermitidos }) {
  const { usuario, logado } = useAuth();

  // Se por algum motivo o estado se perder e não estiver logado, joga pro login
  if (!logado || !usuario) {
    return <Navigate to="/login" replace />;
  }

  // Se a rota exigir cargos específicos e o cargo do usuário não estiver na lista, barra o acesso
  if (cargosPermitidos && !cargosPermitidos.includes(usuario.cargo)) {
    console.warn(`Acesso negado para o cargo: ${usuario.cargo}`);
    return <Navigate to="/" replace />; // Redireciona para o Dashboard (Home)
  }

  // Se passar nas validações, renderiza a página normalmente
  return children;
}