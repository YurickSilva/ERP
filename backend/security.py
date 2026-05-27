import jwt
from datetime import datetime, timedelta
from typing import Union, Any, List  # 👈 Adicionado o List aqui para a trava de cargos
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

# Configuração do algoritmo de Hash de Senha
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Chave secreta local do ERP para assinatura dos tokens
SECRET_KEY = "9b1a7d6e4c3f2b1a5d8e7f9a0b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 480  # O token dura 8 horas (um turno inteiro de trabalho na empresa)

# --- FUNÇÕES DE HASH DE SENHA ---
def gerar_senha_hash(senha: str) -> str:
    """Transforma a senha limpa em um hash incompreensível para salvar no banco."""
    return pwd_context.hash(senha)

def verificar_senha(senha_limpa: str, senha_hash: str) -> bool:
    """Compara a senha que o usuário digitou no login com o hash salvo no banco."""
    return pwd_context.verify(senha_limpa, senha_hash)


# --- FUNÇÕES DE GERAÇÃO DE TOKEN JWT ---
def criar_token_acesso(dados: dict, tempo_expiracao: Union[timedelta, None] = None) -> str:
    """Gera o Token JWT contendo os dados do usuário (username e cargo)."""
    para_codificar = dados.copy()
    
    if tempo_expiracao:
        expirar = datetime.utcnow() + tempo_expiracao
    else:
        expirar = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        
    # Adiciona a claim de expiração obrigatória
    para_codificar.update({"exp": expirar})
    
    # Codifica e assina o token com a nossa chave secreta
    token_codificado = jwt.encode(para_codificar, SECRET_KEY, algorithm=ALGORITHM)
    return token_codificado


# --- FUNÇÃO DE VALIDAÇÃO DE TOKEN JWT ---
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

def obter_usuario_atual(token: str = Depends(oauth2_scheme)) -> dict:
    """Decodifica o token JWT, valida o tempo de expiração e extrai os dados do usuário."""
    credenciais_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Não foi possível validar as credenciais de acesso.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        cargo: str = payload.get("cargo")
        
        if username is None or cargo is None:
            raise credenciais_exception
            
        return {"username": username, "cargo": cargo}
        
    except (jwt.PyJWTError, jwt.ExpiredSignatureError):
        raise credenciais_exception


# ============================================================
# 👇 [ADICIONADO] A CLASSE DE TRAVA POR CARGO (RBAC) 👇
# ============================================================
class ExigirCargo:
    """Classe injetora que verifica se o usuário possui o cargo necessário para a rota."""
    def __init__(self, cargos_permitidos: List[str]):
        self.cargos_permitidos = cargos_permitidos

    def __call__(self, usuario_atual: dict = Depends(obter_usuario_atual)):
        if usuario_atual["cargo"] not in self.cargos_permitidos:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Você não tem permissão de acesso para realizar esta operação."
            )
        return usuario_atual