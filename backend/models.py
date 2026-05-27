import enum
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Enum
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

# --- ENUMS DE CONFIGURAÇÃO DE SEGURANÇA ---
class CargoEnum(str, enum.Enum):
    ADMINISTRADOR = "ADMINISTRADOR"
    GERENTE = "GERENTE"
    VENDEDOR = "VENDEDOR"


# --- NOVO: TABELA DE USUÁRIOS (Etapa 2.3) ---
class Usuario(Base):
    __tablename__ = "usuarios"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    senha_hash = Column(String(255), nullable=False)  # Armazenará a senha criptografada
    cargo = Column(Enum(CargoEnum), default=CargoEnum.VENDEDOR, nullable=False)
    data_cadastro = Column(DateTime, default=datetime.utcnow)

    # Relacionamento: Um usuário pode realizar várias ações monitoradas pelo sistema
    logs = relationship("LogsAuditoria", back_populates="usuario")


# --- NOVO: TABELA DE AUDITORIA DE LOGS (Etapa 2.4) ---
class LogsAuditoria(Base):
    __tablename__ = "logs_auditoria"

    id = Column(Integer, primary_key=True, index=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id"), nullable=True) # Nullable=True caso o sistema faça ações automáticas
    acao = Column(String(100), nullable=False)      # Ex: "DELETAR_VENDA", "ALTERAR_PRECO"
    detalhes = Column(String(500), nullable=False)  # Ex: "Preço do produto ID 5 alterado de 50.0 para 45.0"
    data_acao = Column(DateTime, default=datetime.utcnow)

    # Relacionamentos
    usuario = relationship("Usuario", back_populates="logs")


# --- MODELOS JÁ EXISTENTES REPLICADOS ABAIXO ---

class Cliente(Base):
    __tablename__ = "clientes"

    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String(150), nullable=False)
    cpf_cnpj = Column(String(20), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True)
    telefone = Column(String(20))
    data_cadastro = Column(DateTime, default=datetime.utcnow)

    vendas = relationship("Venda", back_populates="cliente")


class Produto(Base):
    __tablename__ = "produtos"

    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String(150), nullable=False)
    codigo_barras = Column(String(50), unique=True, index=True)
    preco_venda = Column(Float, nullable=False)
    estoque = Column(Integer, default=0)
    data_cadastro = Column(DateTime, default=datetime.utcnow)

    itens = relationship("ItemVenda", back_populates="produto")


class Venda(Base):
    __tablename__ = "vendas"

    id = Column(Integer, primary_key=True, index=True)
    cliente_id = Column(Integer, ForeignKey("clientes.id"))
    valor_total = Column(Float, default=0.0)
    data_venda = Column(DateTime, default=datetime.utcnow)

    cliente = relationship("Cliente", back_populates="vendas")
    itens = relationship("ItemVenda", back_populates="venda")
    financeiro_lancamentos = relationship("Financeiro", back_populates="venda", uselist=False)


class ItemVenda(Base):
    __tablename__ = "itens_venda"

    id = Column(Integer, primary_key=True, index=True)
    venda_id = Column(Integer, ForeignKey("vendas.id"), nullable=False)
    produto_id = Column(Integer, ForeignKey("produtos.id"), nullable=False)
    quantidade = Column(Integer, nullable=False)
    preco_unitario = Column(Float, nullable=False)

    venda = relationship("Venda", back_populates="itens")
    produto = relationship("Produto", back_populates="itens")


class Financeiro(Base):
    __tablename__ = "financeiro"
    
    id = Column(Integer, primary_key=True, index=True)
    venda_id = Column(Integer, ForeignKey("vendas.id"))
    valor = Column(Float, nullable=False)
    status = Column(String, default="A Receber")
    forma_pagamento = Column(String, nullable=False)
    data_lancamento = Column(DateTime, default=datetime.utcnow)

    venda = relationship("Venda", back_populates="financeiro_lancamentos")