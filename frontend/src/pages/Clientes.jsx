import { useState, useEffect } from "react";
import api from "../services/api";
import toast from "react-hot-toast";
import { 
  UserPlus, 
  Users, 
  ShieldCheck, 
  Mail, 
  Phone, 
  Search, 
  ToggleLeft, 
  ToggleRight, 
  Loader2, 
  FileText,
  ArrowUpDown,   // 👈 Alterado de ArrowsUpDown para ArrowUpDown (singular)
  ArrowUpAZ, 
  ArrowDownZA 
} from "lucide-react";

export default function Clientes() {
  // Estados para armazenar os dados
  const [clientes, setClientes] = useState([]);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [cpfCnpj, setCpfCnpj] = useState(""); 
  const [carregando, setCarregando] = useState(true);

  // 🔍 ESTADOS PARA BUSCA E FILTRAGEM
  const [termoBusca, setTermoBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState("TODOS"); 
  const [idMudandoStatus, setIdMudandoStatus] = useState(null); 

  // 🔃 ESTADO DE ORDENAÇÃO: "PADRAO", "CRESCENTE" ou "DECRESCENTE"
  const [ordemNome, setOrdemNome] = useState("PADRAO");

  // 1. Buscar clientes do FastAPI (GET)
  const buscarClientes = async () => {
    try {
      setCarregando(true);
      const resposta = await api.get("/clientes");
      setClientes(resposta.data);
    } catch (erro) {
      console.error("Erro ao buscar clientes:", erro);
      toast.error("Não foi possível carregar a lista de clientes.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    buscarClientes();
  }, []);

  // 2. Cadastrar novo cliente (POST)
  const lidarComCadastro = async (e) => {
    e.preventDefault();
    
    if (!nome || !email || !cpfCnpj) {
      return toast.error("Nome, E-mail e CPF/CNPJ são obrigatórios!");
    }

    const idDoToast = toast.loading("Salvando novo cliente...");

    try {
      const novoCliente = { 
        nome: nome.trim(), 
        email: email.trim(), 
        telefone: telefone.trim() || null,
        cpf_cnpj: cpfCnpj.trim() 
      };
      
      await api.post("/clientes", novoCliente);
      
      toast.success(`Cliente "${nome.trim()}" cadastrado com sucesso!`, { id: idDoToast });

      setNome("");
      setEmail("");
      setTelefone("");
      setCpfCnpj(""); 
      buscarClientes(); 
    } catch (erro) {
      console.error("Erro completo do Axios:", erro);
      if (erro.response && erro.response.data) {
        console.warn("⚠️ DETALHES DO ERRO DO FASTAPI:", JSON.stringify(erro.response.data, null, 2));
      }
      toast.error("Falha ao salvar cliente. Verifique as regras do servidor.", { id: idDoToast });
    }
  };

  // 🔄 3. Alterar Status do Cliente na API
  const alternarStatusCliente = async (id, statusAtual) => {
    const novoStatus = !statusAtual;
    const idDoToast = toast.loading("Atualizando status...");

    try {
      setIdMudandoStatus(id);
      await api.put(`/clientes/${id}/status?status=${novoStatus}`);

      setClientes((listaAnterior) =>
        listaAnterior.map((c) => (c.id === id ? { ...c, status: novoStatus } : c))
      );

      toast.success(novoStatus ? "Cliente ativado com sucesso!" : "Cliente inativado no sistema.", { id: idDoToast });
    } catch (erro) {
      console.error("Erro ao alterar status:", erro);
      toast.error("Não foi possível alterar o status do cliente.", { id: idDoToast });
    } finally {
      setIdMudandoStatus(null);
    }
  };

  // 🔄 LÓGICA DO CICLO DE ORDENAÇÃO (PADRAO -> CRESCENTE -> DECRESCENTE -> PADRAO)
  const alternarOrdenacao = () => {
    if (ordemNome === "PADRAO") setOrdemNome("CRESCENTE");
    else if (ordemNome === "CRESCENTE") setOrdemNome("DECRESCENTE");
    else setOrdemNome("PADRAO");
  };

  // 🔍 LÓGICA DE FILTRAGEM COMBINADA + ORDENAÇÃO
  const clientesFiltradosEOrdenados = (() => {
    // Primeiro filtra os dados
    const filtrados = clientes.filter((cliente) => {
      const clienteAtivo = cliente.status !== false;

      if (statusFiltro === "ATIVOS" && !clienteAtivo) return false;
      if (statusFiltro === "INATIVOS" && clienteAtivo) return false;

      const termo = termoBusca.toLowerCase();
      const nomeBate = cliente.nome?.toLowerCase().includes(termo);
      const emailBate = cliente.email?.toLowerCase().includes(termo);
      const foneBate = cliente.telefone?.toLowerCase().includes(termo);
      const docBate = cliente.cpf_cnpj?.toLowerCase().includes(termo);

      return nomeBate || emailBate || foneBate || docBate;
    });

    // Depois aplica a ordenação baseada no estado 'ordemNome' sem mutar o array original
    if (ordemNome === "CRESCENTE") {
      return [...filtrados].sort((a, b) => (a.nome || "").localeCompare(b.nome || ""));
    }
    if (ordemNome === "DECRESCENTE") {
      return [...filtrados].sort((a, b) => (b.nome || "").localeCompare(a.nome || ""));
    }

    return filtrados; // Retorna o padrão (ordem que veio da API)
  })();

  const totalClientesAtivos = clientes.filter(c => c.status !== false).length;

// Função auxiliar para renderizar o ícone de ordenação correto
  const renderIconeOrdem = () => {
    if (ordemNome === "CRESCENTE") return <ArrowUpAZ size={14} className="text-indigo-600 font-bold" />;
    if (ordemNome === "DECRESCENTE") return <ArrowDownZA size={14} className="text-indigo-600 font-bold" />;
    return <ArrowUpDown size={14} className="text-gray-400 group-hover:text-gray-600" />; // 👈 Aqui também!
  };

  return (
    <div className="space-y-8">
      {/* Cabeçalho */}
      <div>
        <h1 className="text-3xl font-bold text-gray-800 tracking-tight">Gestão de Clientes</h1>
        <p className="text-gray-500 mt-1">Cadastre, gerencie e visualize a base de clientes do seu ERP.</p>
      </div>

      {/* Indicadores Rápidos (Cards) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4">
          <div className="p-3 bg-indigo-100 text-indigo-600 rounded-lg">
            <Users size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Total de Clientes</p>
            <p className="text-2xl font-bold text-gray-800">{clientes.length}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4">
          <div className="p-3 bg-green-100 text-green-600 rounded-lg">
            <ShieldCheck size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Clientes Ativos</p>
            <p className="text-2xl font-bold text-gray-800">{totalClientesAtivos}</p>
          </div>
        </div>
      </div>

      {/* Painel de Ações */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 items-start">
        
        {/* Formulário de Cadastro */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 xl:col-span-1">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-100">
            <UserPlus size={20} className="text-indigo-600" />
            <h2 className="text-lg font-semibold text-gray-800">Novo Cadastro</h2>
          </div>
          
          <form onSubmit={lidarComCadastro} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nome Completo</label>
              <input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm text-gray-800 bg-white"
                placeholder="Ex: Yurick Silva"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">CPF ou CNPJ</label>
              <input
                type="text"
                value={cpfCnpj}
                onChange={(e) => setCpfCnpj(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm text-gray-800 bg-white"
                placeholder="Ex: 000.000.000-00"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm text-gray-800 bg-white"
                placeholder="Ex: cliente@email.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Telefone / WhatsApp</label>
              <input
                type="text"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm text-gray-800 bg-white"
                placeholder="Ex: (54) 99999-9999"
              />
            </div>
            
            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors text-sm mt-2 flex justify-center items-center gap-2 shadow-sm cursor-pointer"
            >
              <UserPlus size={16} />
              Salvar Cliente
            </button>
          </form>
        </div>

        {/* Tabela de Listagem */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 xl:col-span-2 overflow-hidden">
          
          <div className="p-5 border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-gray-800 w-full sm:w-auto">Clientes Cadastrados</h2>
            
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto items-center">
              <select
                value={statusFiltro}
                onChange={(e) => setStatusFiltro(e.target.value)}
                className="w-full sm:w-36 px-2 py-1.5 bg-white border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-700 font-medium"
              >
                <option value="TODOS">Todos os Status</option>
                <option value="ATIVOS">Apenas Ativos</option>
                <option value="INATIVOS">Apenas Inativos</option>
              </select>

              <div className="relative w-full sm:w-56">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar nome, documento, e-mail..."
                  value={termoBusca}
                  onChange={(e) => setTermoBusca(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 bg-white border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-800"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            {carregando ? (
              <div className="p-8 text-center text-gray-500 text-sm">Carregando dados da API...</div>
            ) : clientesFiltradosEOrdenados.length === 0 ? (
              <div className="p-12 text-center text-gray-400 text-sm">
                Nenhum cliente correspondente aos filtros aplicados.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-semibold border-b border-gray-200">
                    {/* 🕵️‍♂️ TH DO NOME TRANSFORMADO EM BOTÃO DE ORDENAÇÃO COM EFEITO HOVER */}
                    <th className="px-6 py-3">
                      <button 
                        onClick={alternarOrdenacao}
                        className="flex items-center gap-1.5 uppercase font-semibold text-xs tracking-wider text-gray-500 hover:text-indigo-600 transition-colors cursor-pointer group outline-none"
                        title="Clique para ordenar por Nome"
                      >
                        Nome / Doc
                        {renderIconeOrdem()}
                      </button>
                    </th>
                    <th className="px-6 py-3">Contato</th>
                    <th className="px-6 py-3 text-center">Status (Clique p/ alterar)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                  {clientesFiltradosEOrdenados.map((cliente) => {
                    const ativo = cliente.status !== false;

                    return (
                      <tr key={cliente.id} className="hover:bg-gray-50/70 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="font-medium text-gray-900">{cliente.nome}</span>
                            <span className="flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                              <FileText size={10} /> {cliente.cpf_cnpj || "Sem documento"}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col space-y-1">
                            <span className="flex items-center gap-1.5 text-xs text-gray-600">
                              <Mail size={12} className="text-gray-400" /> {cliente.email}
                            </span>
                            {cliente.telefone && (
                              <span className="flex items-center gap-1.5 text-xs text-gray-500">
                                <Phone size={12} className="text-gray-400" /> {cliente.telefone}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() => alternarStatusCliente(cliente.id, ativo)}
                            disabled={idMudandoStatus === cliente.id}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold cursor-pointer select-none transition-all border outline-none duration-150 active:scale-95
                              ${ativo 
                                ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100" 
                                : "bg-gray-50 text-gray-400 border-gray-200 hover:bg-gray-100 hover:text-gray-600"
                              }
                              ${idMudandoStatus === cliente.id ? "opacity-50 cursor-wait" : ""}`}
                            title={ativo ? "Mudar para Inativo" : "Mudar para Ativo"}
                          >
                            {idMudandoStatus === cliente.id ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : ativo ? (
                              <ToggleRight size={16} className="text-green-600" />
                            ) : (
                              <ToggleLeft size={16} className="text-gray-400" />
                            )}
                            {ativo ? "Ativo" : "Inativo"}
                          </button>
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