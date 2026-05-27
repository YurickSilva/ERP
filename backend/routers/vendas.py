from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import security

router = APIRouter(prefix="/vendas", tags=["Vendas"])

@router.post("/", response_model=schemas.VendaResponse, status_code=status.HTTP_201_CREATED)
def realizar_venda(
    payload: schemas.VendaCreate, 
    db: Session = Depends(get_db),
    usuario_atual: dict = Depends(security.obter_usuario_atual) # Exige login para vender
):
    # 1. Validação do Cliente
    cliente = db.query(models.Cliente).filter(models.Cliente.id == payload.cliente_id).first()
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado.")

    # 2. Instancia a Venda principal (valor_total começa zerado e é somado dinamicamente)
    nova_venda = models.Venda(
        cliente_id=payload.cliente_id,
        valor_total=0.0
    )
    db.add(nova_venda)
    db.commit()  # Gera o ID da venda necessário para os relacionamentos de chave estrangeira
    db.refresh(nova_venda)

    total_calculado = 0.0

    # 3. Processamento dos Itens (Etapa 3.4 - Validação e Baixa de Estoque)
    for item in payload.itens:
        produto = db.query(models.Produto).filter(models.Produto.id == item.produto_id).first()
        
        if not produto:
            # Desfaz a venda principal se um produto enviado não existir
            db.delete(nova_venda)
            db.commit()
            raise HTTPException(status_code=404, detail=f"Produto com ID {item.produto_id} não encontrado.")
            
        if produto.estoque < item.quantidade:
            # Bloqueia a venda se o estoque for insuficiente
            db.delete(nova_venda)
            db.commit()
            raise HTTPException(
                status_code=400, 
                detail=f"Estoque insuficiente para o produto '{produto.nome}'. Disponível em estoque: {produto.estoque}."
            )

        # Baixa física no estoque do produto
        produto.estoque -= item.quantidade
        
        # Incrementa o valor total da venda
        subtotal_item = item.quantidade * item.preco_unitario
        total_calculado += subtotal_item

        # Cria o registro do item vinculado à venda
        novo_item = models.ItemVenda(
            venda_id=nova_venda.id,
            produto_id=item.produto_id,
            quantidade=item.quantidade,
            preco_unitario=item.preco_unitario
        )
        db.add(novo_item)

    # Atualiza o valor final consolidado da venda
    nova_venda.valor_total = total_calculado

    # ============================================================
    # 🏦 ETAPA 3.5: INTEGRAÇÃO FINANCEIRA AUTOMÁTICA
    # ============================================================
    # Padroniza a string recebida para evitar problemas com maiúsculas/minúsculas
    forma_pagto = payload.forma_pagamento.strip().upper()
    
    # Regra de Negócio: Pix e Dinheiro entram como "Pago". O resto entra como "A Receber".
    if forma_pagto in ["PIX", "DINHEIRO"]:
        status_financeiro = "Pago"
    else:
        status_financeiro = "A Receber"

    # Cria o lançamento financeiro correspondente de forma automatizada
    novo_lancamento = models.Financeiro(
        venda_id=nova_venda.id,
        valor=total_calculado,
        status=status_financeiro,
        forma_pagamento=payload.forma_pagamento
    )
    db.add(novo_lancamento)

    # 4. Commit final e atômico (Garante que tudo salva junto ou nada salva)
    db.commit()
    db.refresh(nova_venda)

    return nova_venda