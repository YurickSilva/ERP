import { useState, useEffect, useMemo } from "react";
import api from "../services/api";
import { 
  ArrowUpRight, Calendar, Wallet, Search, FileSpreadsheet, X, RefreshCw,
  ArrowUp, ArrowDown, ArrowUpDown 
} from "lucide-react";
import { save } from "@tauri-apps/plugin-dialog";
import { writeFile } from "@tauri-apps/plugin-fs";

// 🧠 HOOK INTERNO DE ORDENAÇÃO CÍCLICA (3 ESTADOS)
function useOrdenacao(dadosIniciais, chavePadrao = null, direcaoPadrao = null) {
  const [configOrdenacao, setConfigOrdenacao] = useState({
    chave: chavePadrao,
    direcao: direcaoPadrao,
  });

  const ordenarPor = (chave) => {
    setConfigOrdenacao((prev) => {
      if (prev.chave !== chave) return { chave, direcao: "asc" };
      if (prev.direcao === "asc") return { chave, direcao: "desc" };
      return { chave: null, direcao: null };
    });
  };

  const dadosOrdenados = useMemo(() => {
    const { chave, direcao } = configOrdenacao;
    if (!chave || !direcao) return dadosIniciais;

    return [...dadosIniciais].sort((a, b) => {
      let valA, valB;

      // Resolução dinâmica de chaves complexas/aninhadas
      if (chave === "cliente") {
        valA = a.venda?.cliente?.nome || "";
        valB = b.venda?.cliente?.nome || "";
      } else if (chave === "qtd_itens") {
        valA = a.venda?.itens?.reduce((sum, item) => sum + item.quantidade, 0) || 0;
        valB = b.venda?.itens?.reduce((sum, item) => sum + item.quantidade, 0) || 0;
      } else {
        valA = a[chave];
        valB = b[chave];
      }

      // Tratamento para tipo ISO Date String (data_lancamento)
      if (chave === "data_lancamento") {
        const timeA = valA ? new Date(valA).getTime() : 0;
        const timeB = valB ? new Date(valB).getTime() : 0;
        return direcao === "asc" ? timeA - timeB : timeB - timeA;
      }

      // Tratamento para Strings textuais
      if (typeof valA === "string" && typeof valB === "string") {
        return direcao === "asc"
          ? valA.localeCompare(valB, undefined, { sensitivity: "base" })
          : valB.localeCompare(valA, undefined, { sensitivity: "base" });
      }

      // Tratamento Numérico genérico (Valor, IDs, Itens)
      if (valA === undefined || valA === null) return 1;
      if (valB === undefined || valB === null) return -1;
      if (valA < valB) return direcao === "asc" ? -1 : 1;
      if (valA > valB) return direcao === "asc" ? 1 : -1;
      return 0;
    });
  }, [dadosIniciais, configOrdenacao]);

  return { dadosOrdenados, configOrdenacao, ordenarPor };
}

// 🎨 COMPONENTE AUXILIAR DO INDICADOR VISUAL
function IndicadorOrdenacao({ coluna, config }) {
  if (config.chave !== coluna) {
    return <ArrowUpDown size={12} className="text-gray-300 opacity-40 group-hover:opacity-100 transition-opacity" />;
  }
  return config.direcao === "asc" 
    ? <ArrowUp size={12} className="text-indigo-600 font-bold" /> 
    : <ArrowDown size={12} className="text-indigo-600 font-bold" />;
}

export default function Financeiro() {
  const [movimentacoes, setMovimentacoes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroConexao, setErroConexao] = useState(false);
  const [resumo, setResumo] = useState({ entradas: 0, aReceber: 0, saldoTotal: 0 });

  // 🔍 ESTADOS DE FILTRAGEM E BUSCA
  const [termoBusca, setTermoBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState("TODOS");
  const [formaFiltro, setFormaFiltro] = useState("TODOS");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  const carregarDadosFinanceiros = async () => {
    try {
      setCarregando(true);
      setErroConexao(false);
      const resposta = await api.get("/financeiro"); 
      
      const dados = resposta.data || [];
      setMovimentacoes(dados);

      let entradas = 0;
      let aReceber = 0;

      dados.forEach((mov) => {
        const valorMov = mov.valor ?? mov.total ?? mov.valor_total ?? 0;
        if (mov.status === "Pago") {
          entradas += valorMov;
        } else if (mov.status === "A Receber") {
          aReceber += valorMov;
        }
      });
      
      setResumo({
        entradas: entradas,
        aReceber: aReceber,
        saldoTotal: entradas
      });
    } catch (erro) {
      console.error("Erro ao carregar financeiro do banco:", erro);
      setErroConexao(true);
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarDadosFinanceiros();
  }, []);

  const formatarMoeda = (valor) => {
    const valorSeguro = valor !== undefined && valor !== null ? valor : 0;
    return valorSeguro.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  };

  const limparFiltros = () => {
    setTermoBusca("");
    setStatusFiltro("TODOS");
    setFormaFiltro("TODOS");
    setDataInicio("");
    setDataFim("");
  };

  const lidarComExportacao = async () => {
    try {
      const caminhoDestino = await save({
        title: "Salvar Relatório Financeiro",
        defaultPath: `Relatorio_Financeiro_${new Date().toLocaleDateString("pt-BR").replace(/\//g, "-")}.xlsx`,
        filters: [{ name: "Planilha do Excel", extensions: ["xlsx"] }]
      });

      if (!caminhoDestino) return;

      const resposta = await api.get("/financeiro/exportar", { responseType: "arraybuffer" });
      const dadosArquivo = new Uint8Array(resposta.data);
      await writeFile(caminhoDestino, dadosArquivo);

      alert("📊 Planilha gerada e salva com sucesso no local escolhido!");
    } catch (erro) {
      console.error("Erro na exportação nativa:", erro);
      if (erro.response?.status === 401 || erro.response?.status === 403) {
        alert("Acesso negado: Seu usuário atual não tem permissão para exportar esses dados.");
      } else {
        alert("Não foi possível gerar ou gravar o arquivo do Excel.");
      }
    }
  };

  // 🔍 FILTRAGEM MULTI-CRITÉRIO
  const movimentacoesFiltradas = movimentacoes.filter((mov) => {
    const termo = termoBusca.toLowerCase();
    const nomeCliente = mov.venda?.cliente?.nome?.toLowerCase() || "";
    const refVenda = String(mov.venda_id || "");
    if (termo && !nomeCliente.includes(termo) && !refVenda.includes(termo)) return false;

    if (statusFiltro !== "TODOS" && mov.status !== statusFiltro) return false;
    if (formaFiltro !== "TODOS" && mov.forma_pagamento !== formaFiltro) return false;

    if (dataInicio || dataFim) {
      const dataLancamento = new Date(mov.data_lancamento).setHours(0,0,0,0);
      
      if (dataInicio) {
        const inicio = new Date(dataInicio).setHours(0,0,0,0);
        if (dataLancamento < inicio) return false;
      }
      if (dataFim) {
        const fim = new Date(dataFim).setHours(23,59,59,999);
        if (dataLancamento > fim) return false;
      }
    }
    return true;
  });

  // 🔥 INTEGRAÇÃO DO HOOK: Configurado para Data Decrescente por Padrão ("data_lancamento", "desc")
  const { dadosOrdenados, configOrdenacao, ordenarPor } = useOrdenacao(movimentacoesFiltradas, "data_lancamento", "desc");

  const temFiltroAtivo = termoBusca || statusFiltro !== "TODOS" || formaFiltro !== "TODOS" || dataInicio || dataFim;

  return (
    <div className="space-y-8">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 tracking-tight">Fluxo de Caixa</h1>
          <p className="text-gray-500 mt-1">Controle os recebimentos, status e entradas reais do banco de dados.</p>
        </div>
        
        <button
          onClick={lidarComExportacao}
          disabled={movimentacoesFiltradas.length === 0}
          className="flex items-center justify-center gap-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed self-start sm:self-auto"
        >
          <FileSpreadsheet size={18} />
          Exportar para Excel
        </button>
      </div>

      {/* Cards Financeiros */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4">
          <div className="p-3 bg-green-100 text-green-600 rounded-lg"><ArrowUpRight size={24} /></div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Total de Entradas (Pagas)</p>
            <p className="text-2xl font-bold text-gray-800">{formatarMoeda(resumo.entradas)}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4">
          <div className="p-3 bg-amber-100 text-amber-600 rounded-lg"><Calendar size={24} /></div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Contas a Receber</p>
            <p className="text-2xl font-bold text-gray-800">{formatarMoeda(resumo.aReceber)}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-indigo-100 flex items-center gap-4">
          <div className="p-3 bg-indigo-600 text-white rounded-lg"><Wallet size={24} /></div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Saldo em Caixa</p>
            <p className="text-2xl font-bold text-indigo-600">{formatarMoeda(resumo.saldoTotal)}</p>
          </div>
        </div>
      </div>

      {/* Tabela de Lançamentos */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        
        <div className="p-5 border-b border-gray-100 bg-gray-50/50 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-gray-800">Histórico de Lançamentos</h2>
            {temFiltroAtivo && (
              <button
                onClick={limparFiltros}
                className="flex items-center gap-1 text-xs text-red-600 hover:text-red-700 font-semibold transition-colors cursor-pointer"
              >
                <X size={14} /> Limpar Filtros
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar cliente ou nº venda..."
                value={termoBusca}
                onChange={(e) => setTermoBusca(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-white border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-800"
              />
            </div>

            <div>
              <select
                value={statusFiltro}
                onChange={(e) => setStatusFiltro(e.target.value)}
                className="w-full px-2 py-1.5 bg-white border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-700 font-medium"
              >
                <option value="TODOS">Todos os Status</option>
                <option value="Pago">Apenas Pagos</option>
                <option value="A Receber">Apenas A Receber</option>
              </select>
            </div>

            <div>
              <select
                value={formaFiltro}
                onChange={(e) => setFormaFiltro(e.target.value)}
                className="w-full px-2 py-1.5 bg-white border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-700 font-medium"
              >
                <option value="TODOS">Todas as Formas</option>
                <option value="Pix">Pix</option>
                <option value="Cartão de Crédito">Cartão de Crédito</option>
                <option value="Cartão de Débito">Cartão de Débito</option>
                <option value="Dinheiro">Dinheiro</option>
                <option value="Boleto">Boleto</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-gray-400 uppercase font-bold shrink-0">De:</span>
              <input
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                className="w-full px-2 py-1 bg-white border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-700"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-gray-400 uppercase font-bold shrink-0">Até:</span>
              <input
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                className="w-full px-2 py-1 bg-white border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-700"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          {carregando ? (
            <div className="p-8 text-center text-gray-500 text-sm flex items-center justify-center gap-2">
              <RefreshCw size={16} className="animate-spin text-indigo-600" />
              Consultando banco de dados...
            </div>
          ) : erroConexao ? (
            <div className="p-8 text-center text-red-500 text-sm font-medium">
              Erro ao conectar à API. Verifique se o Back-end está ativo.
            </div>
          ) : movimentacoesFiltradas.length === 0 ? (
            <div className="p-12 text-center text-gray-400 text-sm">
              Nenhum lançamento corresponde aos filtros aplicados.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-semibold border-b border-gray-200 select-none">
                  {/* 🟢 COLUNAS CLICÁVEIS DE ORDENAÇÃO */}
                  <th onClick={() => ordenarPor("cliente")} className="px-6 py-3 cursor-pointer hover:bg-gray-100/80 group transition-colors">
                    <div className="flex items-center gap-1.5">Origem / Cliente <IndicadorOrdenacao coluna="cliente" config={configOrdenacao} /></div>
                  </th>
                  <th onClick={() => ordenarPor("data_lancamento")} className="px-6 py-3 cursor-pointer hover:bg-gray-100/80 group transition-colors">
                    <div className="flex items-center gap-1.5">Data <IndicadorOrdenacao coluna="data_lancamento" config={configOrdenacao} /></div>
                  </th>
                  <th onClick={() => ordenarPor("forma_pagamento")} className="px-6 py-3 cursor-pointer hover:bg-gray-100/80 group transition-colors">
                    <div className="flex items-center gap-1.5">Método <IndicadorOrdenacao coluna="forma_pagamento" config={configOrdenacao} /></div>
                  </th>
                  <th onClick={() => ordenarPor("qtd_itens")} className="px-6 py-3 cursor-pointer hover:bg-gray-100/80 group transition-colors">
                    <div className="flex items-center gap-1.5">Qtd. Itens <IndicadorOrdenacao coluna="qtd_itens" config={configOrdenacao} /></div>
                  </th>
                  <th onClick={() => ordenarPor("valor")} className="px-6 py-3 cursor-pointer hover:bg-gray-100/80 group transition-colors">
                    <div className="flex items-center gap-1.5">Valor <IndicadorOrdenacao coluna="valor" config={configOrdenacao} /></div>
                  </th>
                  <th onClick={() => ordenarPor("status")} className="px-6 py-3 cursor-pointer hover:bg-gray-100/80 group transition-colors">
                    <div className="flex items-center gap-1.5">Status <IndicadorOrdenacao coluna="status" config={configOrdenacao} /></div>
                  </th>
                  <th className="px-6 py-3 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                {/* 💡 ITERAÇÃO SOBRE OS DADOS ORDENADOS PELO HOOK */}
                {dadosOrdenados.map((mov) => {
                  const totalItens = mov.venda?.itens?.reduce((sum, item) => sum + item.quantidade, 0) || 0;
                  const ePago = mov.status === "Pago";

                  return (
                    <tr 
                      key={mov.id} 
                      className={`transition-colors ${
                        ePago ? "hover:bg-gray-50/70" : "bg-amber-50/20 hover:bg-amber-50/40"
                      }`}
                    >
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-900">
                          {mov.venda?.cliente?.nome ?? "Cliente não identificado"}
                        </div>
                        <div className="text-xs text-gray-400">Ref: Venda #{mov.venda_id}</div>
                      </td>
                      <td className="px-6 py-4 text-gray-500">
                        {new Date(mov.data_lancamento).toLocaleDateString("pt-BR")}
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-gray-600 font-medium">{mov.forma_pagamento ?? "Não Informado"}</span>
                      </td>
                      <td className="px-6 py-4 text-gray-500 font-medium">
                        {totalItens} un.
                      </td>
                      <td className="px-6 py-4 font-bold text-gray-900">
                        {formatarMoeda(mov.valor)}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          ePago 
                            ? "bg-green-100 text-green-800 border-green-200" 
                            : "bg-amber-100 text-amber-800 border-amber-200"
                        }`}>
                          {mov.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        {!ePago ? (
                          <button
                            onClick={async () => {
                              try {
                                await api.put(`/financeiro/${mov.id}/pago`);
                                alert("✅ Lançamento baixado com sucesso!");
                                carregarDadosFinanceiros();
                              } catch (err) {
                                alert("Erro ao aplicar baixa no servidor.");
                              }
                            }}
                            className="bg-green-600 hover:bg-green-700 text-white font-semibold text-xs px-3 py-1.5 rounded-lg transition-all cursor-pointer shadow-sm active:scale-95"
                          >
                            Dar Baixa
                          </button>
                        ) : (
                          <span className="text-xs text-gray-400 font-medium italic">Liquidado</span>
                        )}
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
  );
}