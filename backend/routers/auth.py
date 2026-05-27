from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import security

router = APIRouter(prefix="/auth", tags=["Autenticação"])

@router.post("/login", response_model=schemas.Token)
def login(payload: schemas.UserLogin, db: Session = Depends(get_db)):
    # 1. Busca o usuário no banco de dados
    usuario = db.query(models.Usuario).filter(models.Usuario.username == payload.username).first()
    
    # 2. Se não achar, ou se a senha estiver incorreta, retorna erro genérico (segurança)
    if not usuario or not security.verificar_senha(payload.password, usuario.senha_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuário ou senha incorretos.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # 3. Prepara os dados que vão trafegar criptografados dentro do Token JWT
    dados_token = {
        "sub": usuario.username,
        "cargo": usuario.cargo.value  # Pega a string do Enum (.value)
    }
    
    # 4. Gera o token
    access_token = security.criar_token_acesso(dados=dados_token)
    
    # 5. Devolve o payload exatamente como o schema 'Token' do Pydantic exige
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "cargo": usuario.cargo.value,
        "username": usuario.username
    }
    
    # 👇 ADICIONE ESTA ROTA AQUI PARA CONCLUIR O ITEM 3.2 👇
@router.post("/cadastrar", response_model=schemas.UsuarioResponse, status_code=status.HTTP_201_CREATED)
def cadastrar_usuario(payload: schemas.UsuarioCreate, db: Session = Depends(get_db)):
    # 1. Verifica se o nome de usuário já existe no sistema
    usuario_existente = db.query(models.Usuario).filter(models.Usuario.username == payload.username).first()
    if usuario_existente:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Este nome de usuário já está sendo utilizado."
        )
    
    # 2. Criptografa a senha que veio limpa do Front-end usando o bcrypt
    senha_criptografada = security.gerar_senha_hash(payload.password)
    
    # 3. Cria a instância do modelo do SQLAlchemy com a senha protegida
    novo_usuario = models.Usuario(
        username=payload.username,
        senha_hash=senha_criptografada,
        cargo=payload.cargo
    )
    
    # 4. Salva no banco de dados local do Docker
    db.add(novo_usuario)
    db.commit()
    db.refresh(novo_usuario)
    
    # 5. Retorna o usuário criado (o Pydantic vai mascarar a senha automaticamente)
    return novo_usuario