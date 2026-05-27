from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
from contextlib import asynccontextmanager # 👈 Novo import para gerenciar a inicialização
import models
import schemas
import crud
from database import get_db, SessionLocal, engine # 👈 Importado SessionLocal e engine para o Seed
from routers import vendas, dashboard, auth, financeiro, clientes

# ==========================================
# 🚨 FUNÇÃO DE CRIAÇÃO AUTOMÁTICA DE USUÁRIO (SEED)
# ==========================================
def seed_usuario_demo():
    """Garante que as tabelas existem e cria um usuário padrão se o banco estiver vazio."""
    # Garante que as tabelas do SQLite foram geradas fisicamente
    models.Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        if hasattr(models, "Usuario"):
            existe_usuario = db.query(models.Usuario).first()
            
            if not existe_usuario:
                print("\n🚨 [SEED] Nenhum usuário encontrado! Criando conta padrão para a demonstração...")
                
                # Usa a importação e função corretas do seu security.py
                from security import gerar_senha_hash
                senha_final = gerar_senha_hash("123")

                # Usa a coluna correta mapeada no models.py (senha_hash)
                usuario_demo = models.Usuario(
                    username="admin",
                    senha_hash=senha_final,
                    cargo=models.CargoEnum.ADMINISTRADOR # Opcional: já criar como Admin
                )
                
                db.add(usuario_demo)
                db.commit()
                print("✅ [SEED] Usuário 'admin' com a senha '123' gerado com sucesso!\n")
    except Exception as erro:
        print(f"\n❌ [SEED] Erro ao tentar criar usuário padrão: {erro}\n")
    finally:
        db.close()


# ==========================================
# ⏱️ LIFESPAN (GERENCIADOR DE INICIALIZAÇÃO)
# ==========================================
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Executa quando o comando uvicorn inicializa a API
    seed_usuario_demo()
    yield
    # Lógica de encerramento se necessário (vazio)


app = FastAPI(
    title="Meu ERP Portfolio",
    description="API para controle de Clientes, Produtos, Vendas e Fluxo de Caixa.",
    version="1.1.0",
    lifespan=lifespan # 👈 Registra o ciclo de vida na API
)


# ==========================================
# 🔓 CONFIGURAÇÃO DE CORS
# ==========================================
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Em desenvolvimento com Tauri
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"status": "API do ERP rodando com sucesso!"}


# ==========================================
# 👥 ROTAS DE CLIENTES
# ==========================================

@app.post("/clientes", response_model=schemas.ClienteResponse, status_code=status.HTTP_201_CREATED, tags=["Clientes"])
def cadastrar_cliente(cliente: schemas.ClienteCreate, db: Session = Depends(get_db)):
    db_cliente = crud.get_cliente_by_cpf(db, cpf_cnpj=cliente.cpf_cnpj)
    if db_cliente:
        raise HTTPException(status_code=400, detail="Este CPF/CNPJ já está cadastrado.")
    return crud.create_cliente(db=db, cliente=cliente)

@app.get("/clientes", response_model=List[schemas.ClienteResponse], tags=["Clientes"])
def listar_clientes(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_clientes(db, skip=skip, limit=limit)

@app.get("/clientes/{cliente_id}", response_model=schemas.ClienteResponse, tags=["Clientes"])
def obter_cliente(cliente_id: int, db: Session = Depends(get_db)):
    db_cliente = crud.get_cliente(db, cliente_id=cliente_id)
    if not db_cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado.")
    return db_cliente

@app.put("/clientes/{cliente_id}", response_model=schemas.ClienteResponse, tags=["Clientes"])
def atualizar_cliente(cliente_id: int, cliente: schemas.ClienteCreate, db: Session = Depends(get_db)):
    db_cliente = crud.update_cliente(db, cliente_id=cliente_id, cliente_data=cliente)
    if not db_cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado.")
    return db_cliente

@app.delete("/clientes/{cliente_id}", tags=["Clientes"])
def deletar_cliente(cliente_id: int, db: Session = Depends(get_db)):
    sucesso = crud.delete_cliente(db, cliente_id=cliente_id)
    if not sucesso:
        raise HTTPException(status_code=404, detail="Cliente não encontrado.")
    return {"message": "Cliente deletado com sucesso!"}


# ==========================================
# 📦 ROTAS DE PRODUTOS
# ==========================================

@app.post("/produtos", response_model=schemas.ProdutoResponse, status_code=status.HTTP_201_CREATED, tags=["Produtos"])
def cadastrar_produto(produto: schemas.ProdutoCreate, db: Session = Depends(get_db)):
    if produto.codigo_barras:
        db_produto = crud.get_produto_by_codigo(db, codigo_barras=produto.codigo_barras)
        if db_produto:
            raise HTTPException(status_code=400, detail="Este código de barras já está cadastrado.")
    return crud.create_produto(db=db, produto=produto)

@app.get("/produtos", response_model=List[schemas.ProdutoResponse], tags=["Produtos"])
def listar_produtos(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_produtos(db, skip=skip, limit=limit)

@app.get("/produtos/{produto_id}", response_model=schemas.ProdutoResponse, tags=["Produtos"])
def obter_produto(produto_id: int, db: Session = Depends(get_db)):
    db_produto = crud.get_produto(db, produto_id=produto_id)
    if not db_produto:
        raise HTTPException(status_code=404, detail="Produto não encontrado.")
    return db_produto

@app.put("/produtos/{produto_id}", response_model=schemas.ProdutoResponse, tags=["Produtos"])
def atualizar_produto(produto_id: int, produto: schemas.ProdutoCreate, db: Session = Depends(get_db)):
    db_produto = crud.update_produto(db, produto_id=produto_id, produto_data=produto)
    if not db_produto:
        raise HTTPException(status_code=404, detail="Produto não encontrado.")
    return db_produto

@app.delete("/produtos/{produto_id}", tags=["Produtos"])
def deletar_produto(produto_id: int, db: Session = Depends(get_db)):
    sucesso = crud.delete_produto(db, produto_id=produto_id)
    if not sucesso:
        raise HTTPException(status_code=404, detail="Produto não encontrado.")
    return {"message": "Produto deletedo com sucesso!"}


# ==========================================
# 🛒 ROTAS DE VENDAS
# ==========================================

@app.post("/vendas", response_model=schemas.VendaResponse, status_code=status.HTTP_201_CREATED, tags=["Vendas"])
def realizar_venda(venda: schemas.VendaCreate, db: Session = Depends(get_db)):
    return crud.create_venda(db=db, venda_data=venda)

@app.get("/vendas", response_model=List[schemas.VendaResponse], tags=["Vendas"])
def listar_vendas(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_vendas(db, skip=skip, limit=limit)

@app.get("/vendas/{venda_id}", response_model=schemas.VendaResponse, tags=["Vendas"])
def obter_venda(venda_id: int, db: Session = Depends(get_db)):
    db_venda = crud.get_venda(db, venda_id=venda_id)
    if not db_venda:
        raise HTTPException(status_code=404, detail="Venda não encontrada.")
    return db_venda


# ==========================================
# 💰 ROTAS DO FINANCEIRO E DASHBOARD
# ==========================================

@app.get("/financeiro", response_model=List[schemas.FinanceiroResponse], tags=["Financeiro"])
def listar_lancamentos_financeiros(db: Session = Depends(get_db)):
    return db.query(models.Financeiro).all()

@app.put("/financeiro/{lancamento_id}/pago", response_model=schemas.FinanceiroResponse, tags=["Financeiro"])
def baixar_lancamento_financeiro(lancamento_id: int, db: Session = Depends(get_db)):
    lancamento_atualizado = crud.dar_baixa_financeiro(db, lancamento_id)
    if not lancamento_atualizado:
        raise HTTPException(status_code=404, detail="Lançamento financeiro não encontrado.")
    return lancamento_atualizado

@app.get("/dashboard/estatisticas", tags=["Dashboard"])
def obter_dados_dashboard(db: Session = Depends(get_db)):
    return crud.get_dashboard_stats(db)


# Roteadores Oficiais
app.include_router(auth.router)
app.include_router(vendas.router)
app.include_router(dashboard.router)
app.include_router(financeiro.router)
app.include_router(financeiro.router, prefix="/financeiro", tags=["Financeiro"])
app.include_router(clientes.router)