Markdown
# ERP Local - Sistema de Gestão de Clientes e Estoque

> **Status do Projeto:** Concluído (Fase de Homologação Local)  
> **Ambiente de Destino:** Infraestrutura de Rede Local (Intranet) Offline  
> **Arquitetura:** Descentralizada / On-Premises Baseada em Micro-servidores Locais

---

## 1. Visão Geral do Sistema
Este sistema consiste em uma solução integrada de ERP desenvolvida para gerenciar o fluxo de **Clientes** e **Catálogo de Produtos/Estoque** de forma 100% autônoma e offline. O ecossistema foi projetado sob a premissa de máxima eficiência operacional, utilizando uma API robusta e assíncrona como camada de backend e uma interface rica, responsiva e performática no frontend.

---

## 2. Arquitetura da Rede Local Offline (On-Premises)

Para garantir segurança absoluta dos dados e eliminar a dependência de conexões externas com a internet, o sistema opera em uma infraestrutura **Edge/Local Isolated**:

[ Terminais de Operação ] <---> [ Switch Local (LAN) ] <---> [ Micro-Servidor Central ]
(Frontend React)                                              (FastAPI + SQLite)


* **Servidor de Aplicação & Dados:** Um único nó da rede local (computador dedicado ou máquina de suporte estável) atua como servidor centralizado da Intranet, hospedando tanto a API (FastAPI) quanto a base de dados relacional.
* **Distribuição Interna:** As estações de trabalho (terminais de cadastro e caixas) acessam o frontend distribuído na rede e realizam requisições HTTP diretamente para o IP estático do servidor local (ex: `http://192.168.1.50:8000`).

---

## 3. Ganhos de Performance e Análise Estatística

A migração de um modelo tradicional em nuvem (Cloud-Native) para uma infraestrutura puramente local (On-Premises) trouxe incrementos significativos na velocidade de processamento de requisições:

### Latência de Rede (RTT)
* **Ambiente Cloud Tradicional:** Média de **45ms a 120ms** por requisição, dependendo da qualidade do link de internet de banda larga (sujeito a oscilações e perda de pacotes).
* **Ambiente Local (Gigabit Ethernet):** Latência nominal inferior a **2ms** ($<0.002s$).

### Velocidade de Escrita e Leitura (I/O)
O banco de dados armazena os dados diretamente em um arquivo local indexado. Por dispensar a camada de transporte de rede (TCP/IP) que bancos em nuvem exigem, transações simples de leitura e escrita operam na velocidade nativa do barramento de armazenamento do servidor (SATA III / NVMe), permitindo taxas de transferência massivas e eliminando gargalos comuns de concorrência em horários de pico.

---

## 4. Análise de Custo-Benefício (Zero Custos Cloud)

A escolha arquitetural eliminou completamente os custos recorrentes associados a provedores de nuvem (AWS, Azure ou Google Cloud). Abaixo consta o demonstrativo comparativo de despesas projetadas para uma infraestrutura de microempresa:

| Componente Cloud Estimado | Custo Mensal Médio (USD) | Custo Mensal (BRL - Est.) | Equivalente Local On-Premises |
| :--- | :---: | :---: | :--- |
| **Database Instance** (ex: AWS RDS PostgreSQL db.t4g.micro) | \$15.00 | R\$ 75,00 | **R\$ 0,00** (SQLite em disco local) |
| **Application Hosting** (ex: AWS EC2 / Render / Railway) | \$7.00 | R\$ 35,00 | **R\$ 0,00** (Instância FastAPI local) |
| **Data Transfer / Egress** (Tráfego de rede consumido) | \$3.00 | R\$ 15,00 | **R\$ 0,00** (Tráfego local via Switch) |
| **TOTAL MENSAL** | **\$25.00** | **R\$ 125,00** | **R\$ 0,00** |
| **TOTAL ANUAL PROJETADO** | **\$300.00** | **R\$ 1.500,00** | **R\$ 0,00 (Economia de 100%)** |

> 💡 **Nota de Sustentabilidade Financeira:** O único custo atrelado ao sistema é a depreciação do hardware local existente e o consumo elétrico marginal do micro-servidor, ativos que a empresa já possui e mantém ativos rotineiramente.

---

## 5. Demonstração Prática da Aplicação

Abaixo constam os registros visuais da aplicação em pleno funcionamento no ambiente de homologação:

### 5.1. Painel de Gestão de Clientes
Interface de controle de registros de parceiros comerciais, incluindo ferramentas de busca em tempo real por múltiplos campos (Nome, Documento, E-mail), indicadores rápidos de atividade e o mecanismo de ordenação alfabética tripla.
![Módulo de Clientes Rodando](./assets/prints/modulo_clientes.png)

### 5.2. Catálogo e Controle Crítico de Estoque
Módulo responsável pela entrada automatizada de mercadorias. Conta com detecção de duplicidade por Código de Barras (EAN), cards interativos de alerta para produtos com estoque igual ou inferior a 5 unidades, e ordenação multi-coluna (Nome, Preço e Quantidade).
![Módulo de Estoque Rodando](./assets/prints/modulo_produtos.png)

---

## 6. Stack Tecnológica Utilizada

* **Frontend:** React.js, Vite, Tailwind CSS (Design System Minimalista), Lucide React (Ícones Vetoriais), React Hot Toast (Feedbacks Assíncronos).
* **Backend:** FastAPI (Python 3.x), Uvicorn (Servidor ASGI de alta performance).
* **Banco de Dados:** SQLite (Engine SQL embutida em arquivo, dispensando serviços de background complexos).
* **Comunicação:** Axios (Cliente HTTP com tratamento customizado de exceções).

---

## 7. Protocolo de Inicialização Local (Deployment)

Para rodar a infraestrutura completa na máquina servidora, siga os passos abaixo:

### Backend
1. Navegue até a pasta do servidor: `cd backend`
2. Ative o ambiente virtual: `source venv/bin/activate` (ou `venv\Scripts\activate` no Windows)
3. Inicie o servidor ASGI: `uvicorn main:app --host 0.0.0.0 --port 8000`
*(O parâmetro `--host 0.0.0.0` é crucial para permitir que outras máquinas da rede local encontrem a API).*

### Frontend
1. Navegue até a pasta do cliente: `cd frontend`
2. Certifique-se de que o arquivo `.env` aponta para o IP do servidor: `VITE_API_URL=http://<IP_DO_SERVIDOR>:8000`