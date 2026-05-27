import { useState, useMemo } from "react";

export function useOrdenacao(dadosIniciais, chavePadrao = null, direcaoPadrao = null) {
  // Define o estado inicial. Se passarmos parâmetros, ele começa ordenando por ali (ex: data desc)
  const [configOrdenacao, setConfigOrdenacao] = useState({
    chave: chavePadrao,
    direcao: direcaoPadrao,
  });

  const ordenarPor = (chave) => {
    setConfigOrdenacao((prev) => {
      // 1. Clique em coluna nova -> vira Ascendente
      if (prev.chave !== chave) {
        return { chave, direcao: "asc" };
      }
      // 2. Já estava em Ascendente -> vira Descendente
      if (prev.direcao === "asc") {
        return { chave, direcao: "desc" };
      }
      // 3. Já estava em Descendente -> volta ao Padrão/Natural da API
      return { chave: null, direcao: null };
    });
  };

  const dadosOrdenados = useMemo(() => {
    const { chave, direcao } = configOrdenacao;

    // Se não houver ordenação ativa ativa pelo usuário nem padrão, mantém a lista original
    if (!chave || !direcao) return dadosIniciais;

    return [...dadosIniciais].sort((a, b) => {
      let valA = a[chave];
      let valB = b[chave];

      // --- TRATAMENTO PARA DATAS (Especificamente para o formato DD/MM/AAAA do Financeiro) ---
      if (chave === "data" && typeof valA === "string" && typeof valB === "string") {
        // Converte "27/05/2026" em um formato comparável invertendo as strings "20260527"
        const partesA = valA.split("/");
        const partesB = valB.split("/");
        const dataA = partesA[2] + partesA[1] + partesA[0];
        const dataB = partesB[2] + partesB[1] + partesB[0];
        
        return direcao === "asc" ? dataA.localeCompare(dataB) : dataB.localeCompare(dataA);
      }

      // --- TRATAMENTO PARA STRINGS (Nome, Produto, Método, Categoria...) ---
      if (typeof valA === "string" && typeof valB === "string") {
        return direcao === "asc"
          ? valA.localeCompare(valB, undefined, { sensitivity: "base" })
          : valB.localeCompare(valA, undefined, { sensitivity: "base" });
      }

      // --- TRATAMENTO PARA NÚMEROS (Estoque, Preço, Valor, Itens) ---
      // Caso venha null/undefined, joga para o fim
      if (valA === undefined || valA === null) return 1;
      if (valB === undefined || valB === null) return -1;

      if (valA < valB) return direcao === "asc" ? -1 : 1;
      if (valA > valB) return direcao === "asc" ? 1 : -1;
      return 0;
    });
  }, [dadosIniciais, configOrdenacao]);

  return { dadosOrdenados, configOrdenacao, ordenarPor };
}