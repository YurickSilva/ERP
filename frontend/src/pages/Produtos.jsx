import { useState, useEffect } from "react";
import api from "../services/api";
import toast from "react-hot-toast"; 
import { 
  PlusCircle, 
  Package, 
  Layers, 
  Tag, 
  Search, 
  AlertTriangle, 
  X, 
  Barcode,
  ArrowUpDown,   
  ArrowUpAZ, 
  ArrowDownZA,
  ArrowUp10,    // 👈 Novos ícones para ordenação numérica
  ArrowDown01 
} from "lucide-react";

export default function Produtos() {
  const [produtos, setProdutos] = useState([]);
  const [nome, setNome] = useState("");
  const [codigoBarras, setCodigoBarras] = useState(""); 
  const [preco, setPreco] = useState("");
  const [estoque, setEstoque] = useState("");
  const [carregando, setCarregando] = useState(true);

  const [termoBusca, setTermoBusca] = useState("");
  const [filtrarCriticos, setFiltrarCriticos] = useState(false);

  // 🔃 AGORA O ESTADO GUARDA A COLUNA E A DIREÇÃO
  // coluna: "nome", "preco", "estoque" ou null (padrão)
  // direcao: "ASC", "DESC" ou null
  const [ordenacao, setOrdenacao] = useState({ coluna: null, direcao: null });

  const buscarProdutos = async () => {
    try {
      setCarregando(true);
      const resposta = await api.get("/produtos");
      setProdutos(resposta.data);
    } catch (erro) {
      console.error("Erro ao buscar produtos:", erro);
      toast.error("Não foi possível carregar a lista de produtos."); 
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    buscarProdutos();
  }, []);

  const lidarComEntradaEstoque = async (e) => {
    e.preventDefault();
    if (!nome || !preco || !estoque) {
      return toast.error("Todos os campos são obrigatórios!"); 
    }

    const eanInformado = codigoBarras.trim();
    const nomeInformado = nome.trim().toLowerCase();

    const produtoExistente = produtos.find(
      (p) => 
        (eanInformado && p.codigo_barras === eanInformado) || 
        p.nome.toLowerCase() === nomeInformado
    );

    const idDoToast = toast.loading("Processando movimentação no estoque...");

    try {
      if (produtoExistente) {
        const novaQuantidade = produtoExistente.estoque + parseInt(estoque, 10);
        
        const payloadAtualizacao = {
          nome: produtoExistente.nome, 
          codigo_barras: produtoExistente.codigo_barras,
          preco_venda: parseFloat(preco), 
          estoque: novaQuantidade
        };

        await api.put(`/produtos/${produtoExistente.id}`, payloadAtualizacao);
        
        toast.success(`Estoque de "${produtoExistente.nome}" reabastecido! Novo total: ${novaQuantidade} un.`, { id: idDoToast });
      } else {
        const novoProduto = {
          nome: nome.trim(),
          codigo_barras: eanInformado || null,
          preco_venda: parseFloat(preco),
          estoque: parseInt(estoque, 10)
        };

        await api.post("/produtos", novoProduto);
        
        toast.success(`"${nome.trim()}" cadastrado com sucesso no catálogo!`, { id: idDoToast });
      }
      
      setNome("");
      setCodigoBarras("");
      setPreco("");
      setEstoque("");
      buscarProdutos();
    } catch (erro) {
      console.error("Erro ao processar movimentação de estoque:", erro);
      toast.error("Erro ao salvar dados. Verifique a conexão com o servidor local.", { id: idDoToast });
    }
  };

  const formatarMoeda = (valor) => {
    const valorSeguro = valor !== undefined && valor !== null ? valor : 0;
    return valorSeguro.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  };

  // 🔄 NOVA LÓGICA DINÂMICA DE ALTERNANTE DE COLUNAS
  const lidarComOrdenacao = (colunaAlvo) => {
    setOrdenacao((prev) => {
      // Se clicou na mesma coluna que já estava ativa
      if (prev.coluna === colunaAlvo) {
        if (prev.direcao === "ASC") return { coluna: colunaAlvo, direcao: "DESC" };
        return { coluna: null, direcao: null }; // Volta ao padrão da API
      }
      // Se clicou em uma coluna nova, começa com ASC (Crescente)
      return { coluna: colunaAlvo, direcao: "ASC" };
    });
  };

  // 🔍 FILTRAGEM + ORDENAÇÃO DINÂMICA MULTI-COLUNA
  const produtosFiltradosEOrdenados = (() => {
    const filtrados = produtos.filter((produto) => {
      if (filtrarCriticos && (produto.estoque || 0) > 5) {
        return false;
      }
      const termo = termoBusca.toLowerCase();
      return (
        produto.nome?.toLowerCase().includes(termo) ||
        produto.codigo_barras?.toLowerCase().includes(termo) ||
        String(produto.id).includes(termo)
      );
    });

    const { coluna, direcao } = ordenacao;

    // Se nenhuma coluna estiver selecionada, retorna a lista na ordem da API
    if (!coluna || !direcao) return filtrados;

    return [...filtrados].sort((a, b) => {
      if (coluna === "nome") {
        const valorA = a.nome || "";
        const valorB = b.nome || "";
        return direcao === "ASC" 
          ? valorA.localeCompare(valorB) 
          : valorB.localeCompare(valorA);
      }

      if (coluna === "preco") {
        // Mapeia as possíveis chaves de preço vindas da sua API
        const valorA = a.preco ?? a.preco_venda ?? a.preco_unitario ?? 0;
        const valorB = b.preco ?? b.preco_venda ?? b.preco_unitario ?? 0;
        return direcao === "ASC" ? valorA - valorB : valorB - valorA;
      }

      if (coluna === "estoque") {
        const valorA = a.estoque || 0;
        const valorB = b.estoque || 0;
        return direcao === "ASC" ? valorA - valorB : valorB - valorA;
      }

      return 0;
    });
  })();

  const itensCriticos = produtos.filter(p => (p.estoque || 0) <= 5).length;

  // Função auxiliar para renderizar o ícone correspondente à coluna
  const renderIconeOrdem = (colunaAlvo, tipo = "texto") => {
    if (ordenacao.coluna !== colunaAlvo) {
      return <ArrowUpDown size={14} className="text-gray-400 group-hover:text-gray-600" />;
    }

    if (ordenacao.direcao === "ASC") {
      return tipo === "texto" 
        ? <ArrowUpAZ size={14} className="text-indigo-600 font-bold" />
        : <ArrowUp10 size={14} className="text-indigo-600 font-bold" />;
    }

    return tipo === "texto" 
      ? <ArrowDownZA size={14} className="text-indigo-600 font-bold" />
      : <ArrowDown01 size={14} className="text-indigo-600 font-bold" />;
  };

  return (
    <div className="space-y-8">
      {/* Cabeçalho */}
      <div>
        <h1 className="text-3xl font-bold text-gray-800 tracking-tight">Catálogo de Produtos</h1>
        <p className="text-gray-500 mt-1">Gerencie seu estoque, preços e entradas de mercadorias.</p>
      </div>

      {/* Indicadores Rápidos */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4">
          <div className="p-3 bg-indigo-100 text-indigo-600 rounded-lg">
            <Package size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Variedade de Itens</p>
            <p className="text-2xl font-bold text-gray-800">{produtos.length} Produtos</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4">
          <div className="p-3 bg-blue-100 text-blue-600 rounded-lg">
            <Layers size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Total em Estoque</p>
            <p className="text-2xl font-bold text-gray-800">
              {produtos.reduce((total, prod) => total + (prod.estoque || 0), 0)} un.
            </p>
          </div>
        </div>

        <button
          onClick={() => itensCriticos > 0 && setFiltrarCriticos(!filtrarCriticos)}
          disabled={itensCriticos === 0}
          className={`p-6 rounded-xl shadow-sm border flex items-center justify-between text-left transition-all duration-200 w-full outline-none group ${
            itensCriticos === 0 
              ? "bg-white border-gray-200 opacity-60 cursor-not-allowed" 
              : filtrarCriticos
                ? "bg-red-600 border-red-700 text-white ring-2 ring-red-500 ring-offset-2"
                : "bg-white border-gray-200 hover:border-red-300 hover:shadow-md cursor-pointer"
          }`}
        >
          <div className="flex items-center gap-4">
            <div className={`p-3 rounded-lg transition-colors ${
              filtrarCriticos ? "bg-red-700 text-white" : "bg-red-100 text-red-600"
            }`}>
              <AlertTriangle size={24} />
            </div>
            <div>
              <p className={`text-sm font-medium ${filtrarCriticos ? "text-red-100" : "text-gray-500"}`}>
                Estoque Crítico (≤ 5 un.)
              </p>
              <p className={`text-2xl font-bold ${filtrarCriticos ? "text-white" : "text-red-700"}`}>
                {itensCriticos} {itensCriticos === 1 ? "item" : "itens"}
              </p>
            </div>
          </div>
          
          {itensCriticos > 0 && (
            <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-md transition-colors ${
              filtrarCriticos 
                ? "bg-white text-red-700" 
                : "bg-red-50 text-red-700 group-hover:bg-red-100"
            }`}>
              {filtrarCriticos ? "Filtrado (Clique p/ Limpar)" : "Ver Itens"}
            </span>
          )}
        </button>
      </div>

      {/* Painel de Ações */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 items-start">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 xl:col-span-1">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-100">
            <PlusCircle size={20} className="text-indigo-600" />
            <div className="flex flex-col">
              <h2 className="text-lg font-semibold text-gray-800 leading-none">Entrada de Mercadoria</h2>
              <span className="text-[11px] text-gray-400 mt-0.5">Cadastre ou adicione unidades ao estoque</span>
            </div>
          </div>
          
          <form onSubmit={lidarComEntradaEstoque} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Código de Barras (EAN)</label>
              <div className="relative">
                <Barcode className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={codigoBarras}
                  onChange={(e) => setCodigoBarras(e.target.value)}
                  className="w-full pl-9 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm text-gray-800 bg-white font-mono"
                  placeholder="Opcional para novos / Chave para existentes"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nome do Produto</label>
              <input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm text-gray-800 bg-white"
                placeholder="Ex: Placa de Vídeo RX 580"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Preço de Venda Praticado (R$)</label>
              <input
                type="number"
                step="0.01"
                value={preco}
                onChange={(e) => setPreco(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm text-gray-800 bg-white"
                placeholder="0.00"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantidade da Entrada</label>
              <input
                type="number"
                value={estoque}
                onChange={(e) => setEstoque(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm text-gray-800 bg-white"
                placeholder="Quantidade que acabou de chegar"
              />
            </div>
            
            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors text-sm mt-2 flex justify-center items-center gap-2 shadow-sm cursor-pointer"
            >
              <PlusCircle size={16} />
              Processar Entrada
            </button>
          </form>
        </div>

        {/* Tabela de Listagem de Estoque */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 xl:col-span-2 overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-gray-800">Itens Cadastrados</h2>
              {filtrarCriticos && (
                <span className="inline-flex items-center gap-1 bg-red-100 text-red-800 text-[11px] font-medium px-2 py-0.5 rounded-full border border-red-200">
                  Apenas Críticos
                  <X size={12} className="cursor-pointer hover:bg-red-200 rounded-full" onClick={() => setFiltrarCriticos(false)} />
                </span>
              )}
            </div>
            
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar por nome ou código..."
                value={termoBusca}
                onChange={(e) => setTermoBusca(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 bg-white border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-800"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            {carregando ? (
              <div className="p-8 text-center text-gray-500 text-sm">Carregando estoque...</div>
            ) : produtosFiltradosEOrdenados.length === 0 ? (
              <div className="p-12 text-center text-gray-400 text-sm">
                {filtrarCriticos 
                  ? "Excelente! Nenhum item com estoque crítico no momento."
                  : termoBusca 
                    ? "Nenhum produto corresponde à sua pesquisa." 
                    : "Nenhum produto em estoque. Registre uma entrada de mercadoria ao lado!"}
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-semibold border-b border-gray-200">
                    
                    {/* 🔃 ORDENAR POR PRODUTO (TEXTO) */}
                    <th className="px-6 py-3">
                      <button 
                        onClick={() => lidarComOrdenacao("nome")}
                        className="flex items-center gap-1.5 uppercase font-semibold text-xs tracking-wider text-gray-500 hover:text-indigo-600 transition-colors cursor-pointer group outline-none"
                      >
                        Produto
                        {renderIconeOrdem("nome", "texto")}
                      </button>
                    </th>

                    {/* 🔃 ORDENAR POR PREÇO (NUMÉRICO) */}
                    <th className="px-6 py-3">
                      <button 
                        onClick={() => lidarComOrdenacao("preco")}
                        className="flex items-center gap-1.5 uppercase font-semibold text-xs tracking-wider text-gray-500 hover:text-indigo-600 transition-colors cursor-pointer group outline-none"
                      >
                        Preço Unitário
                        {renderIconeOrdem("preco", "numero")}
                      </button>
                    </th>

                    {/* 🔃 ORDENAR POR ESTOQUE (NUMÉRICO) */}
                    <th className="px-6 py-3">
                      <button 
                        onClick={() => lidarComOrdenacao("estoque")}
                        className="flex items-center gap-1.5 uppercase font-semibold text-xs tracking-wider text-gray-500 hover:text-indigo-600 transition-colors cursor-pointer group outline-none"
                      >
                        Qtd. Estoque
                        {renderIconeOrdem("estoque", "numero")}
                      </button>
                    </th>

                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                  {produtosFiltradosEOrdenados.map((produto) => {
                    const deEstoqueCritico = (produto.estoque || 0) <= 5;
                    return (
                      <tr key={produto.id} className={`transition-colors ${deEstoqueCritico ? "bg-red-50/40 hover:bg-red-50/70" : "hover:bg-gray-50/70"}`}>
                        <td className="px-6 py-4 font-medium text-gray-900">
                          <div className="flex items-center gap-2">
                            <Tag size={14} className={deEstoqueCritico ? "text-red-400" : "text-gray-400"} />
                            <div className="flex flex-col">
                              <span>{produto.nome}</span>
                              {produto.codigo_barras && <span className="text-[10px] text-gray-400 font-mono">EAN: {produto.codigo_barras}</span>}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-900 font-medium">
                          {formatarMoeda(produto.preco ?? produto.preco_venda ?? produto.preco_unitario)}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${deEstoqueCritico ? "bg-red-100 text-red-800 border border-red-200" : "bg-green-100 text-green-800 border border-green-200"}`}>
                            {deEstoqueCritico && <AlertTriangle size={12} className="shrink-0" />}
                            {produto.estoque} un
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}