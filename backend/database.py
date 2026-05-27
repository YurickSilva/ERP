from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

DATABASE_URL = "postgresql://postgres:2231@localhost:5432/postgres"

# O Engine é o motor que gerencia os disparos de comandos para o banco
engine = create_engine(DATABASE_URL)

# A SessionLocal é o que usaremos nas rotas para abrir/fechar transações
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# A classe Base será herdada por todos os nossos modelos de tabelas futuros
Base = declarative_base()

# Função utilitária que abre a conexão quando uma rota é chamada e fecha quando ela termina
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()