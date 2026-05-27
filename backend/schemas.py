from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import List, Optional
from datetime import datetime
from enum import Enum

# ==========================================
# 👥 SCHEMAS DE CLIENTE
# ==========================================

class ClienteBase(BaseModel):
    nome: str = Field(..., max_length=150, description="Nome completo do cliente")
    cpf_cnpj: str = Field(..., max_length=20, description="CPF ou CNPJ apenas números")
    email: Optional[EmailStr] = None
    telefone: Optional[str] = None

class ClienteCreate(ClienteBase):
    pass

class ClienteResponse(ClienteBase):
    id: int
    data_cadastro: datetime

    class Config:
        from_attributes = True


# ==========================================
# 📦 SCHEMAS DE PRODUTO
# ==========================================

class ProdutoBase(BaseModel):
    nome: str = Field(..., max_length=150)
    codigo_barras: Optional[str] = Field(None, max_length=50)
    preco_venda: float = Field(..., gt=0, description="O preço deve ser maior que zero")
    estoque: int = Field(0, ge=0, description="O estoque não pode ser negativo")

class ProdutoCreate(ProdutoBase):
    pass

class ProdutoResponse(ProdutoBase):
    id: int
    data_cadastro: datetime

    class Config:
        from_attributes = True


# ==========================================
# 🛒 SCHEMAS DE ITENS DA VENDA
# ==========================================

class ItemVendaBase(BaseModel):
    produto_id: int
    quantidade: int = Field(..., gt=0, description="Quantidade deve ser no mínimo 1")
    preco_unitario: float = Field(..., ge=0)

class ItemVendaCreate(ItemVendaBase):
    pass

class ItemVendaResponse(ItemVendaBase):
    id: int
    venda_id: int

    class Config:
        from_attributes = True


# ==========================================
# 💰 SCHEMAS DE VENDA
# ==========================================

class VendaBase(BaseModel):
    cliente_id: int

class VendaCreate(VendaBase):
    itens: List[ItemVendaCreate]
    forma_pagamento: str  # Captura a forma escolhida no PDV (Pix, Dinheiro, Boleto, etc.)

class VendaResponse(VendaBase):
    id: int
    data_venda: datetime
    valor_total: float
    itens: List[ItemVendaResponse] = []

    class Config:
        from_attributes = True


# ==========================================
# 🏦 SCHEMAS RELACIONAIS PARA O FINANCEIRO
# ==========================================

class ClienteFinanceiroResumo(BaseModel):
    nome: str

    class Config:
        from_attributes = True

class ItemFinanceiroResumo(BaseModel):
    quantidade: int

    class Config:
        from_attributes = True

class VendaFinanceiroResumo(BaseModel):
    id: int
    cliente: ClienteFinanceiroResumo  # Aninha o modelo do cliente para pegar o nome
    itens: List[ItemFinanceiroResumo]  # Aninha os itens para calcular a quantidade física

    class Config:
        from_attributes = True

class FinanceiroResponse(BaseModel):
    id: int
    venda_id: int
    valor: float
    status: str
    forma_pagamento: str
    data_lancamento: datetime
    venda: VendaFinanceiroResumo  # Objeto montado via ORM contendo dados de outras tabelas

    class Config:
        from_attributes = True


# ==========================================
# 🔒 [NOVO] SCHEMAS DE AUTENTICAÇÃO E SEGURANÇA
# ==========================================

class CargoEnum(str, Enum):
    ADMINISTRADOR = "ADMINISTRADOR"
    GERENTE = "GERENTE"
    VENDEDOR = "VENDEDOR"

# O que a API exige no cadastro de um usuário novo
class UsuarioCreate(BaseModel):
    username: str = Field(..., max_length=50)
    password: str = Field(..., description="Senha limpa digitada pelo usuário")
    cargo: CargoEnum

# O que o sistema retorna ao ler dados de um usuário (Mascarando a senha hash por segurança)
class UsuarioResponse(BaseModel):
    id: int
    username: str
    cargo: CargoEnum
    data_cadastro: datetime

    model_config = ConfigDict(from_attributes=True)

# Payload exigido na rota POST /auth/login
class UserLogin(BaseModel):
    username: str
    password: str

# Resposta padrão enviada ao Front-end/Tauri com a chave de acesso JWT
class Token(BaseModel):
    access_token: str
    token_type: str
    cargo: str
    username: str

class TokenData(BaseModel):
    username: Optional[str] = None
    cargo: Optional[str] = None


# ==========================================
# 📑 [NOVO] SCHEMAS DE AUDITORIA (LOGS)
# ==========================================

class LogAuditoriaCreate(BaseModel):
    usuario_id: Optional[int] = None
    acao: str
    detalhes: str

class LogAuditoriaResponse(BaseModel):
    id: int
    usuario_id: Optional[int]
    acao: str
    detalhes: str
    data_acao: datetime
    usuario: Optional[UsuarioResponse] = None # Acopla os dados de quem fez a alteração

    model_config = ConfigDict(from_attributes=True)
    
# ==========================================
# 📊 SCHEMAS DE DASHBOARD / ESTATÍSTICAS
# ==========================================

class TopProdutoResumo(BaseModel):
    nome: str
    quantidade_vendida: int

class DashboardEstatisticasResponse(BaseModel):
    faturamento_total: float
    saldo_caixa: float
    contas_a_receber: float
    top_produtos: List[TopProdutoResumo]