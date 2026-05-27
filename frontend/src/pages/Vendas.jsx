import { useState, useEffect } from "react";
import api from "../services/api";
import { ShoppingCart, User, Package, Plus, Trash2, CheckCircle } from "lucide-react";

export default function Vendas() {
  // Dados vindos da API
  const [clientes, setClientes] = useState([]);
  const [produtos, setProdutos] = useState([]);

  // Estados da Venda Atual
  const [clienteSelecionado, setClienteSelecionado] = useState("");
  const [produtoSelecionado, setProdutoSelecionado] = useState("");
  const [quantidade, setQuantidade] = useState(1);
  const [carrinho, setCarrinho] = useState([]);
  const [formaPagamento, setFormaPagamento] = useState("Pix"); // CORRIGIDO: Agora no lugar certo!

  // Carregar dados iniciais do FastAPI
  useEffect(() => {
    const carregarDados = async () => {
      try {
        const [resClientes, resProdutos] = await Promise.all([
          api.get("/clientes"),
          api.get("/produtos")
        ]);
        setClientes(resClientes.data || []);
        setProdutos(resProdutos.data || []);
      } catch (erro) {
        console.error("Erro ao carregar dados para o PDV:", erro);
      }
    };
    carregarDados();
  }, []);

  // Adicionar item ao carrinho
  const adicionarAoCarrinho = () => {
    if (!produtoSelecionado) return alert("Selecione um produto primeiro!");
    
    const produto = produtos.find((p) => p.id === parseInt(produtoSelecionado, 10));
    if (!produto) return;

    const precoDefinido = produto.preco ?? produto.preco_venda ?? produto.preco_unitario ?? 0;
    const itemExistente = carrinho.find((item) => item.id === produto.id);

    if (itemExistente) {
      setCarrinho(
        carrinho.map((item) =>
          item.id === produto.id
            ? { ...item, quantidade: item.quantidade + parseInt(quantidade, 10) }
            : item
        )
      );
    } else {
      setCarrinho([...carrinho, { ...produto, preco_efetivo: precoDefinido, quantidade: parseInt(quantidade, 10) }]);
    }

    setProdutoSelecionado("");
    setQuantidade(1);
  };

  // Remover item do carrinho
  const removerDoCarrinho = (id) => {
    setCarrinho(carrinho.filter((item) => item.id !== id));
  };

  // Calcular o valor total bruto do carrinho
  const calcularTotal = () => {
    return carrinho.reduce((total, item) => total + (item.preco_efetivo ?? 0) * item.quantidade, 0);
  };

  // Finalizar o pedido e enviar ao FastAPI (POST)
  const finalizarVenda = async () => {
    if (!clienteSelecionado) return alert("Por favor, selecione um cliente!");
    if (carrinho.length === 0) return alert("O carrinho está vazio!");

    try {
      const payloadVenda = {
        cliente_id: parseInt(clienteSelecionado, 10),
        forma_pagamento: formaPagamento, // CORRIGIDO: Enviando para o Back-end
        itens: carrinho.map((item) => ({
          produto_id: item.id,
          quantidade: item.quantidade,
          preco_unitario: item.preco_efetivo
        }))
      };

      await api.post("/vendas", payloadVenda);
      
      alert("🎉 Venda realizada com sucesso!");
      setCarrinho([]);
      setClienteSelecionado("");
      setFormaPagamento("Pix"); // Reseta para o padrão
    } catch (erro) {
      console.error("Erro ao finalizar venda:", erro);
      alert("Erro ao processar venda no servidor. Verifique o Back-end.");
    }
  };

  return (
    <div className="space-y-8">
      {/* Cabeçalho */}
      <div>
        <h1 className="text-3xl font-bold text-gray-800 tracking-tight">Ponto de Venda (PDV)</h1>
        <p className="text-gray-500 mt-1">Monte o carrinho, selecione o cliente e processe vendas em tempo real.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* LADO ESQUERDO: Configuração da Venda e Seleção de Itens */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* Box 1: Identificar Cliente */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center gap-2 mb-4 pb-2 border-b border-gray-100">
              <User size={18} className="text-indigo-600" />
              <h2 className="text-md font-semibold text-gray-800">1. Identificar Cliente</h2>
            </div>
            <select
              value={clienteSelecionado}
              onChange={(e) => setClienteSelecionado(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-white text-gray-800"
            >
              <option value="">-- Selecione o Cliente --</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>

          {/* Box 2: Adicionar Itens */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center gap-2 mb-4 pb-2 border-b border-gray-100">
              <Package size={18} className="text-indigo-600" />
              <h2 className="text-md font-semibold text-gray-800">2. Escolher Produtos</h2>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Produto</label>
                <select
                  value={produtoSelecionado}
                  onChange={(e) => setProdutoSelecionado(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-white text-gray-800"
                >
                  <option value="">-- Selecione o Produto --</option>
                  {produtos.map((p) => {
                    const precoSeguro = p.preco ?? p.preco_venda ?? p.preco_unitario ?? 0;
                    return (
                      <option key={p.id} value={p.id}>
                        {p.nome} - ({precoSeguro.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="flex gap-3">
                <div className="w-1/3">
                  <label className="block text-xs font-medium text-gray-500 mb-1">Qtd.</label>
                  <input
                    type="number"
                    min="1"
                    value={quantidade}
                    onChange={(e) => setQuantidade(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm text-center bg-white text-gray-800"
                  />
                </div>
                <div className="w-2/3 flex items-end">
                  <button
                    onClick={adicionarAoCarrinho}
                    type="button"
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 rounded-lg transition-colors text-sm flex justify-center items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Plus size={16} /> Adicionar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* LADO DIREITO: Carrinho de Compras e Fechamento */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-[520px]">
          
          {/* Topo do Carrinho */}
          <div className="p-5 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <ShoppingCart size={20} className="text-indigo-600" />
              <h2 className="text-lg font-semibold text-gray-800">Carrinho de Compras</h2>
            </div>
            <span className="text-xs font-medium bg-indigo-100 text-indigo-800 px-2.5 py-1 rounded-full">
              {carrinho.reduce((acc, item) => acc + item.quantidade, 0)} itens
            </span>
          </div>

          {/* Lista de Itens Rolável */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {carrinho.length === 0 ? (
              <div className="h-full flex flex-col justify-center items-center text-gray-400 text-sm gap-2">
                <ShoppingCart size={32} className="stroke-1" />
                <span>O carrinho está aguardando produtos...</span>
              </div>
            ) : (
              carrinho.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors">
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-800 text-sm">{item.nome}</h4>
                    <p className="text-xs text-gray-500">
                      {item.quantidade}x de {(item.preco_efetivo ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-bold text-gray-900 text-sm">
                      {((item.preco_efetivo ?? 0) * item.quantidade).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </span>
                    <button
                      onClick={() => removerDoCarrinho(item.id)}
                      className="text-red-500 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Rodapé de Fechamento e Resumo de Valores */}
          <div className="p-5 bg-gray-900 text-white border-t border-gray-800 space-y-4">
            
            {/* Seletor de Forma de Pagamento integrado no design do rodapé */}
            <div className="grid grid-cols-1 gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Forma de Pagamento
              </label>
              <select
                value={formaPagamento}
                onChange={(e) => setFormaPagamento(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-700 bg-gray-800 text-white font-medium rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition-shadow appearance-none cursor-pointer"
              >
                <option value="Pix">⚡ Pix (Baixa Automática)</option>
                <option value="Dinheiro">💵 Dinheiro (Baixa Automática)</option>
                <option value="Cartão de Crédito">💳 Cartão de Crédito (Contas a Receber)</option>
                <option value="Boleto">📄 Boleto (Contas a Receber)</option>
                <option value="A Prazo">⏳ A Prazo (Contas a Receber)</option>
              </select>
            </div>

            <hr className="border-gray-800" />

            {/* Exibição do Total */}
            <div className="flex justify-between items-center">
              <span className="text-gray-400 text-sm font-medium">Total da Venda:</span>
              <span className="text-3xl font-extrabold text-green-400 tracking-tight">
                {calcularTotal().toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </span>
            </div>
            
            {/* Botão de Disparo */}
            <button
              onClick={finalizarVenda}
              disabled={carrinho.length === 0}
              className={`w-full font-bold py-3.5 px-4 rounded-xl transition-all flex justify-center items-center gap-2 text-md shadow-md ${
                carrinho.length === 0
                  ? "bg-gray-800 text-gray-500 cursor-not-allowed"
                  : "bg-green-500 hover:bg-green-600 text-white cursor-pointer hover:shadow-lg active:scale-[0.99]"
              }`}
            >
              <CheckCircle size={18} /> Finalizar e Emitir Cupom
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}