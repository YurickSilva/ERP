from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import Optional
from database import get_db
import models
import schemas
import security

router = APIRouter(prefix="/produtos", tags=["Produtos"])

# ==========================================
# 🔍 LISTAR PRODUTOS COM FILTROS SERVER-SIDE
# ==========================================
@router.get("/", response_model=list[schemas.ProdutoResponse])
def listar_produtos(
    db: Session = Depends(get_db),
    usuario_atual: dict = Depends(security.obter_usuario_atual),
    search: Optional[str] = Query(None, description="Busca por nome ou código de barras"),
    estoque_baixo: Optional[bool] = Query(None, description="Se True, filtra produtos com estoque < 5")
):
    # Inicia a query base no modelo de Produto
    query = db.query(models.Produto)

    # Filtro de Busca Textual (Case Insensitive - ignora maiúsculas/minúsculas)
    if search:
        query = query.filter(
            (models.Produto.nome.ilike(f"%{search}%")) | 
            (models.Produto.codigo_barras.ilike(f"%{search}%"))
        )

    # Filtro de Regra de Negócio: Estoque Crítico
    if estoque_baixo is True:
        query = query.filter(models.Produto.estoque < 5)

    # Executa a query final já filtrada pelo banco de dados
    return query.all()


# ==========================================
# 📦 CADASTRAR PRODUTO (Apenas Admin e Gerente)
# ==========================================
@router.post(
    "/", 
    response_model=schemas.ProdutoResponse, 
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(security.ExigirCargo(["ADMINISTRADOR", "GERENTE"]))] # 👈 Trava de Cargo
)
def criar_produto(payload: schemas.ProdutoCreate, db: Session = Depends(get_db)):
    novo_produto = models.Produto(**payload.model_dump())
    db.add(novo_produto)
    db.commit()
    db.refresh(novo_produto)
    return novo_produto


# ==========================================
# 🔄 ATUALIZAR PRODUTO (Apenas Admin e Gerente)
# ==========================================
@router.put(
    "/{id}", 
    response_model=schemas.ProdutoResponse,
    dependencies=[Depends(security.ExigirCargo(["ADMINISTRADOR", "GERENTE"]))] # 👈 Trava de Cargo
)
def atualizar_produto(id: int, payload: schemas.ProdutoCreate, db: Session = Depends(get_db)):
    produto = db.query(models.Produto).filter(models.Produto.id == id).first()
    if not produto:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
        
    for key, value in payload.model_dump().items():
        setattr(produto, key, value)
        
    db.commit()
    db.refresh(produto)
    return produto


# ==========================================
# ❌ DELETAR PRODUTO (Estritamente ADMINISTRADOR)
# ==========================================
@router.delete(
    "/{id}", 
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(security.ExigirCargo(["ADMINISTRADOR"]))] # 👈 Apenas o Admin deleta
)
def deletar_produto(id: int, db: Session = Depends(get_db)):
    produto = db.query(models.Produto).filter(models.Produto.id == id).first()
    if not produto:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
        
    db.delete(produto)
    db.commit()
    return None