import { useState, useEffect } from "react";
import api from "../services/api";
import { DollarSign, Users, Package, Clock, TrendingUp } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

export default function Dashboard() {
  const [metricas, setMetricas] = useState({
    totalVendido: 0,
    totalClientes: 0,
    totalProdutos: 0,
    contasAReceber: 0
  });
  const [topProdutos, setTopProdutos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    const buscarDadosDashboard = async () => {
      try {
        setCarregando(true);
        setAviso("");
        const resposta = await api.get("/dashboard/estatisticas");
        
        if (resposta.data) {
          setMetricas({
            totalVendido: resposta.data.total_vendido || 0,
            totalClientes: resposta.data.total_clientes || 0,
            totalProdutos: resposta.data.total_produtos || 0,
            contasAReceber: resposta.data.contas_a_receber || 0
          });
          setTopProdutos(resposta.data.top_produtos || []);
        }
      } catch (erro) {
        console.error("Erro ao carregar indicadores do dashboard:", erro);
        setAviso("Não foi possível carregar os indicadores consolidados. Verifique o endpoint '/dashboard/estatisticas'.");
      } finally {
        setCarregando(false);
      }
    };

    buscarDadosDashboard();
  }, []);

  const formatarMoeda = (valor) => {
    return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  };

  // Função para encurtar nomes muito grandes no eixo X do gráfico
  const limitarTextoXAxis = (texto) => {
    if (typeof texto === "string" && texto.length > 15) {
      return `${texto.substring(0, 15)}...`;
    }
    return texto;
  };

  return (
    <div className="space-y-8">
      {/* Cabeçalho */}
      <div>
        <h1 className="text-3xl font-bold text-gray-800 tracking-tight">Dashboard Executivo</h1>
        <p className="text-gray-500 mt-1">Visão em tempo real de faturamento, clientes e desempenho de estoque.</p>
      </div>

      {aviso && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-sm font-medium">
          {aviso}
        </div>
      )}

      {/* Grid de Cards Analíticos Adaptados para Valores Extensos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* CARD 1: Faturamento */}
        <div className="bg-white p-1 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4 min-w-0">
          <div className="p-3 bg-green-100 text-green-600 rounded-lg flex-shrink-0">
            <DollarSign size={24} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-Sm text-gray-500 font-medium truncate">Faturamento Total</p>
            <p className="text-xl sm:text-2x2 font-bold text-gray-800 tracking-tight truncate">
              {carregando ? "..." : formatarMoeda(metricas.totalVendido)}
            </p>
          </div>
        </div>

        {/* CARD 2: Clientes */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4 min-w-0">
          <div className="p-3 bg-blue-100 text-blue-600 rounded-lg flex-shrink-0">
            <Users size={24} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-gray-500 font-medium truncate">Clientes Ativos</p>
            <p className="text-xl sm:text-2x2 font-bold text-gray-800 tracking-tight truncate">
              {carregando ? "..." : metricas.totalClientes}
            </p>
          </div>
        </div>

        {/* CARD 3: Mix */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4 min-w-0">
          <div className="p-3 bg-indigo-100 text-indigo-600 rounded-lg flex-shrink-0">
            <Package size={24} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-gray-500 font-medium truncate">Mix de Produtos</p>
            <p className="text-xl sm:text-2x2 font-bold text-gray-800 tracking-tight truncate">
              {carregando ? "..." : metricas.totalProdutos}
            </p>
          </div>
        </div>

        {/* CARD 4: Contas a Receber */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4 min-w-0">
          <div className="p-3 bg-amber-100 text-amber-600 rounded-lg flex-shrink-0">
            <Clock size={24} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-gray-500 font-medium truncate">Contas a Receber</p>
            <p className="text-xl sm:text-2x2 font-bold text-gray-800 tracking-tight truncate">
              {carregando ? "..." : formatarMoeda(metricas.contasAReceber)}
            </p>
          </div>
        </div>
      </div>

      {/* Seção Gráfica: Top Produtos */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <div className="flex items-center gap-2 mb-6">
          <TrendingUp size={20} className="text-indigo-600" />
          <h2 className="text-lg font-semibold text-gray-800">Top 5 Produtos Mais Vendidos</h2>
        </div>

        <div className="h-80 w-full">
          {carregando ? (
            <div className="h-full flex justify-center items-center text-gray-400 text-sm">Carregando dados...</div>
          ) : topProdutos.length === 0 ? (
            <div className="h-full flex justify-center items-center text-gray-400 text-sm">
              Sem dados de vendas suficientes para renderizar o gráfico.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProdutos} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                
                {/* 🔄 SOLUÇÃO AQUI: interval={0} força renderizar todos, e tickFormatter evita que se sobreponham */}
                <XAxis 
                  dataKey="nome" 
                  stroke="#6b7280" 
                  fontSize={12} 
                  tickLine={false} 
                  interval={0} 
                  tickFormatter={limitarTextoXAxis}
                />
                
                <YAxis stroke="#6b7280" fontSize={12} tickLine={false} axisLine={false} />
                
                {/* O Tooltip continuará mostrando o nome completo ao passar o mouse */}
                <Tooltip 
                  cursor={{ fill: '#f3f4f6' }}
                  contentStyle={{ backgroundColor: '#111827', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
                <Bar dataKey="quantidade" fill="#FE5000" radius={[4, 4, 0, 0]} barSize={40} name="Qtd. Vendida" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}