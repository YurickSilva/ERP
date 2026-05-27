from sqlalchemy.orm import Session
import models
import schemas
from fastapi import HTTPException
from sqlalchemy import func

# ==========================================
# 👥 CRUD DE CLIENTES
# ==========================================

def get_cliente(db: Session, cliente_id: int):
    return db.query(models.Cliente).filter(models.Cliente.id == cliente_id).first()

def get_cliente_by_cpf(db: Session, cpf_cnpj: str):
    return db.query(models.Cliente).filter(models.Cliente.cpf_cnpj == cpf_cnpj).first()

def get_clientes(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Cliente).offset(skip).limit(limit).all()

def create_cliente(db: Session, cliente: schemas.ClienteCreate):
    db_cliente = models.Cliente(
        nome=cliente.nome,
        cpf_cnpj=cliente.cpf_cnpj,
        email=cliente.email,
        telefone=cliente.telefone
    )
    db.add(db_cliente)
    db.commit()
    db.refresh(db_cliente)
    return db_cliente

def update_cliente(db: Session, cliente_id: int, cliente_data: schemas.ClienteCreate):
    db_cliente = get_cliente(db, cliente_id)
    if db_cliente:
        db_cliente.nome = cliente_data.nome
        db_cliente.cpf_cnpj = cliente_data.cpf_cnpj
        db_cliente.email = cliente_data.email
        db_cliente.telefone = cliente_data.telefone
        db.commit()
        db.refresh(db_cliente)
    return db_cliente

def delete_cliente(db: Session, cliente_id: int):
    db_cliente = get_cliente(db, cliente_id)
    if db_cliente:
        db.delete(db_cliente)
        db.commit()
        return True
    return False


# ==========================================
# 📦 CRUD DE PRODUTOS
# ==========================================

def get_produto(db: Session, produto_id: int):
    return db.query(models.Produto).filter(models.Produto.id == produto_id).first()

def get_produto_by_codigo(db: Session, codigo_barras: str):
    return db.query(models.Produto).filter(models.Produto.codigo_barras == codigo_barras).first()

def get_produtos(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Produto).offset(skip).limit(limit).all()

def create_produto(db: Session, produto: schemas.ProdutoCreate):
    db_produto = models.Produto(
        nome=produto.nome,
        codigo_barras=produto.codigo_barras,
        preco_venda=produto.preco_venda,
        estoque=produto.estoque
    )
    db.add(db_produto)
    db.commit()
    db.refresh(db_produto)
    return db_produto

def update_produto(db: Session, produto_id: int, produto_data: schemas.ProdutoCreate):
    db_produto = get_produto(db, produto_id)
    if db_produto:
        db_produto.nome = produto_data.nome
        db_produto.codigo_barras = produto_data.codigo_barras
        db_produto.preco_venda = produto_data.preco_venda
        db_produto.estoque = produto_data.estoque
        db.commit()
        db.refresh(db_produto)
    return db_produto

def delete_produto(db: Session, produto_id: int):
    db_produto = get_produto(db, produto_id)
    if db_produto:
        db.delete(db_produto)
        db.commit()
        return True
    return False


# ==========================================
# 🛒 LÓGICA DE VENDAS E ESTOQUE
# ==========================================

def create_venda(db: Session, venda_data: schemas.VendaCreate):
    # 1. Validar se o cliente da venda realmente existe
    db_cliente = db.query(models.Cliente).filter(models.Cliente.id == venda_data.cliente_id).first()
    if not db_cliente:
        raise HTTPException(status_code=404, detail=f"Cliente com ID {venda_data.cliente_id} não encontrado.")

    db_venda = models.Venda(
        cliente_id=venda_data.cliente_id,
        valor_total=0.0
    )
    db.add(db_venda)
    db.flush()  # Gera o ID da venda

    valor_total_calculado = 0.0

    # 2. Percorrer a lista de itens e deduzir estoque
    for item in venda_data.itens:
        db_produto = db.query(models.Produto).filter(models.Produto.id == item.produto_id).first()
        if not db_produto:
            raise HTTPException(status_code=404, detail=f"Produto com ID {item.produto_id} não encontrado.")

        if db_produto.estoque < item.quantidade:
            raise HTTPException(
                status_code=400, 
                detail=f"Estoque insuficiente para o produto '{db_produto.nome}'. Estoque atual: {db_produto.estoque}, Solicitado: {item.quantidade}"
            )

        db_produto.estoque -= item.quantidade
        valor_item = item.quantidade * item.preco_unitario
        valor_total_calculado += valor_item

        db_item = models.ItemVenda(
            venda_id=db_venda.id,
            produto_id=item.produto_id,
            quantidade=item.quantidade,
            preco_unitario=item.preco_unitario
        )
        db.add(db_item)

    db_venda.valor_total = valor_total_calculado
    
    # Regra de Negócio: Pix e Dinheiro entram como "Pago". O restante entra como "A Receber".
    status_inicial = "Pago" if venda_data.forma_pagamento in ["Pix", "Dinheiro"] else "A Receber"

    db_financeiro = models.Financeiro(
        venda_id=db_venda.id,
        valor=valor_total_calculado,
        forma_pagamento=venda_data.forma_pagamento,
        status=status_inicial
    )
    db.add(db_financeiro)

    db.commit()
    db.refresh(db_venda)
    return db_venda

def get_vendas(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Venda).offset(skip).limit(limit).all()

def get_venda(db: Session, venda_id: int):
    return db.query(models.Venda).filter(models.Venda.id == venda_id).first()


# ==========================================
# 🏦 CONTROLE DE BAIXA MANUAL (FINANCEIRO)
# ==========================================

def dar_baixa_financeiro(db: Session, lancamento_id: int):
    lancamento = db.query(models.Financeiro).filter(models.Financeiro.id == lancamento_id).first()
    if lancamento:
        lancamento.status = "Pago"
        db.commit()
        db.refresh(lancamento)
    return lancamento


# ==========================================
# 📊 FUNÇÃO PARA O DASHBOARD (ESTATÍSTICAS)
# ==========================================

def get_dashboard_stats(db: Session):
    total_vendido = db.query(func.sum(models.Venda.valor_total)).scalar() or 0.0
    total_clientes = db.query(func.count(models.Cliente.id)).scalar() or 0
    total_produtos = db.query(func.count(models.Produto.id)).scalar() or 0
    contas_a_receber = db.query(func.sum(models.Financeiro.valor)).filter(models.Financeiro.status == "A Receber").scalar() or 0.0

    quantidade_somada = func.sum(models.ItemVenda.quantidade)
    top_produtos_query = (
        db.query(models.Produto.nome, quantidade_somada.label("total_vendido"))
        .join(models.ItemVenda, models.Produto.id == models.ItemVenda.produto_id)
        .group_by(models.Produto.id, models.Produto.nome)
        .order_by(quantidade_somada.desc())
        .limit(5)
        .all()
    )

    top_produtos = [{"nome": item[0], "quantidade": item[1]} for item in top_produtos_query]

    dados_dashboard = {
        "total_vendido": total_vendido,
        "total_clientes": total_clientes,
        "total_produtos": total_produtos,
        "contas_a_receber": contas_a_receber,
        "top_produtos": top_produtos
    }
    
    return dados_dashboard