from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
import models
import schemas
import security

# Esta rota de métricas e relatórios é restrita a Administradores e Gerentes
router = APIRouter(
    prefix="/dashboard", 
    tags=["Dashboard"],
    dependencies=[Depends(security.ExigirCargo(["ADMINISTRADOR", "GERENTE"]))]
)

@router.get("/estatisticas", response_model=schemas.DashboardEstatisticasResponse)
def obter_estatisticas(db: Session = Depends(get_db)):
    # 1. Faturamento Total (Regime de Competência: Soma de todas as vendas registradas)
    faturamento = db.query(func.coalesce(func.sum(models.Venda.valor_total), 0.0)).scalar()

    # 2. Saldo de Caixa (Regime de Caixa: Apenas o que já foi efetivamente "Pago")
    saldo = db.query(
        func.coalesce(
            func.sum(models.Financeiro.valor), 0.0
        )
    ).filter(models.Financeiro.status == "Pago").scalar()

    # 3. Contas a Receber (Valores que ainda vão entrar no fluxo de caixa)
    a_receber = db.query(
        func.coalesce(
            func.sum(models.Financeiro.valor), 0.0
        )
    ).filter(models.Financeiro.status == "A Receber").scalar()

    # 4. Top 5 Produtos mais vendidos (Grupamento e ordenação por quantidade)
    # Aplicamos um "fix" no nome usando fatiamento de string caso o nome seja excessivamente longo, evitando quebrar o layout do Recharts
    produtos_agrupados = db.query(
        models.Produto.nome,
        func.sum(models.ItemVenda.quantidade).label("total_qtd")
    ).join(models.ItemVenda, models.Produto.id == models.ItemVenda.produto_id)\
     .group_by(models.Produto.id)\
     .order_by(func.sum(models.ItemVenda.quantidade).desc())\
     .limit(5)\
     .all()

    # Formata a lista dos top produtos aplicando a trava de tamanho no nome (ex: max 15 caracteres + ...)
    top_5 = []
    for nome_produto, qtd in produtos_agrupados:
        nome_formatado = nome_produto if len(nome_produto) <= 15 else f"{nome_produto[:15]}..."
        top_5.append({
            "nome": nome_formatado,
            "quantidade_vendida": int(qtd)
        })

    return {
        "faturamento_total": float(faturamento),
        "saldo_caixa": float(saldo),
        "contas_a_receber": float(a_receber),
        "top_produtos": top_5
    }