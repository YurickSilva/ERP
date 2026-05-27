from fastapi import APIRouter, Depends, HTTPException, status, Query, Response
from sqlalchemy.orm import Session
from typing import Optional
from database import get_db
import models
import schemas
import security

router = APIRouter(prefix="/clientes", tags=["Clientes"])

# ==========================================
# 🔍 LISTAR CLIENTES COM FILTROS SERVER-SIDE
# ==========================================
@router.get("/", response_model=list[schemas.ClienteResponse])
def listar_clientes(
    db: Session = Depends(get_db),
    usuario_atual: dict = Depends(security.obter_usuario_atual),
    search: Optional[str] = Query(None, description="Busca por nome ou CPF/CNPJ")
):
    query = db.query(models.Cliente)

    if search:
        query = query.filter(
            (models.Cliente.nome.ilike(f"%{search}%")) | 
            (models.Cliente.cpf_cnpj.like(f"%{search}%"))
        )

    return query.all()

# ==========================================
# 👥 CADASTRAR CLIENTE (Qualquer funcionário logado)
# ==========================================
@router.post("/", response_model=schemas.ClienteResponse, status_code=status.HTTP_201_CREATED)
def criar_cliente(
    payload: schemas.ClienteCreate, 
    db: Session = Depends(get_db),
    usuario_atual: dict = Depends(security.obter_usuario_atual)
):
    # Verifica se já existe o CPF/CNPJ cadastrado
    if payload.cpf_cnpj:
        cliente_existente = db.query(models.Cliente).filter(models.Cliente.cpf_cnpj == payload.cpf_cnpj).first()
        if cliente_existente:
            raise HTTPException(status_code=400, detail="Já existe um cliente cadastrado com este CPF/CNPJ.")
        
    novo_cliente = models.Cliente(**payload.model_dump())
    db.add(novo_cliente)
    db.commit()
    db.refresh(novo_cliente)
    return novo_cliente


# ==========================================
# 🔄 ATUALIZAR CLIENTE COMPLETO (Apenas Admin e Gerente)
# ==========================================
@router.put(
    "/{id}", 
    response_model=schemas.ClienteResponse,
    dependencies=[Depends(security.ExigirCargo(["ADMINISTRADOR", "GERENTE"]))]
)
def atualizar_cliente(id: int, payload: schemas.ClienteCreate, db: Session = Depends(get_db)):
    cliente = db.query(models.Cliente).filter(models.Cliente.id == id).first()
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado.")
        
    for key, value in payload.model_dump().items():
        setattr(cliente, key, value)
        
    db.commit()
    db.refresh(cliente)
    return cliente


# ==========================================
# 🔄 ALTERAR STATUS DO CLIENTE (Ativar/Inativar via Toggle)
# ==========================================
# Qualquer usuário autenticado pode alterar a situação comercial do cliente
@router.put("/{id}/status", response_model=schemas.ClienteResponse)
def alterar_status_cliente(
    id: int, 
    status: bool, 
    db: Session = Depends(get_db),
    usuario_atual: dict = Depends(security.obter_usuario_atual)
):
    cliente = db.query(models.Cliente).filter(models.Cliente.id == id).first()
    
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado.")
        
    cliente.status = status
    db.commit()
    db.refresh(cliente)
    return cliente


# ==========================================
# ❌ DELETAR CLIENTE (Estritamente ADMINISTRADOR)
# ==========================================
@router.delete(
    "/{id}", 
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(security.ExigirCargo(["ADMINISTRADOR"]))]
)
def deletar_cliente(id: int, db: Session = Depends(get_db)):
    cliente = db.query(models.Cliente).filter(models.Cliente.id == id).first()
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado.")
        
    db.delete(cliente)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)