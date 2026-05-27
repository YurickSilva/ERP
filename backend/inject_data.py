"""
===================================================================
👥 CREDENCIAIS DE TESTE GERADAS PELO SCRIPT (ANOTE PARA O FRONT-END)
===================================================================

1. Cargo: ADMINISTRADOR
   - Username: admin_teste
   - Senha:  admin123

2. Cargo: GERENTE
   - Username: gerente_teste
   - Senha:  gerente123

3. Cargo: VENDEDOR
   - Username: vendedor_teste
   - Senha:  vendedor123

* Nota: Seu usuário administrador principal pessoal NÃO será afetado ou apagado.
===================================================================
"""

import random
from datetime import datetime, timedelta, timezone
from database import SessionLocal
import models
from models import CargoEnum
import security  # Importa suas funções de criptografia hash

def limpar_e_injetar_dados():
    db = SessionLocal()
    print("🚀 Iniciando a reinicialização e injeção de dados no banco...")

    try:
        # ==========================================
        # 🧹 PASSO 1: LIMPEZA DAS TABELAS (RESPEITANDO FKs)
        # ==========================================
        print("🧹 Apagando dados antigos (mantendo seu administrador original)...")
        
        # Tabelas dependentes primeiro
        db.query(models.LogsAuditoria).delete()
        db.query(models.Financeiro).delete()
        db.query(models.ItemVenda).delete()
        db.query(models.Venda).delete()
        db.query(models.Produto).delete()
        db.query(models.Cliente).delete()

        # Limpeza de usuários: Mantém APENAS o seu usuário
        SEU_USERNAME_ADMIN_REAL = "Yurick" 
        db.query(models.Usuario).filter(models.Usuario.username != SEU_USERNAME_ADMIN_REAL).delete()
        
        db.commit()
        print("✅ Limpeza seletiva concluída com sucesso.")

        # ==========================================
        # 👥 PASSO 2: CRIAÇÃO DOS USUÁRIOS DE TESTE
        # ==========================================
        print("👥 Injetando novos perfis de usuários com senhas criptografadas...")
        
        usuarios_faker = [
            {"username": "admin_teste", "senha": "admin123", "cargo": CargoEnum.ADMINISTRADOR},
            {"username": "gerente_teste", "senha": "gerente123", "cargo": CargoEnum.GERENTE},
            {"username": "vendedor_teste", "senha": "vendedor123", "cargo": CargoEnum.VENDEDOR}
        ]

        usuarios_criados = {}
        for u in usuarios_faker:
            existe = db.query(models.Usuario).filter(models.Usuario.username == u["username"]).first()
            if not existe:
                novo_usuario = models.Usuario(
                    username=u["username"],
                    senha_hash=security.gerar_senha_hash(u["senha"]), # Usa a criptografia do seu security.py
                    cargo=u["cargo"]
                )
                db.add(novo_usuario)
                db.flush() # Atualiza para gerar o ID imediatamente
                usuarios_criados[u["cargo"]] = novo_usuario
            else:
                usuarios_criados[u["cargo"]] = existe

        # ==========================================
        # 📦 PASSO 3: MASSA DE DADOS - PRODUTOS
        # ==========================================
        print("📦 Injetando mix de produtos de tecnologia e hardware...")
        produtos_dados = [
            {"nome": "Placa de Vídeo RX 580 8GB", "codigo_barras": "7891011121314", "preco_venda": 650.00, "estoque": 4}, 
            {"nome": "Memória RAM DDR4 8GB 3200MHz", "codigo_barras": "7891011121315", "preco_venda": 180.00, "estoque": 25},
            {"nome": "Processador Ryzen 5 5600X", "codigo_barras": "7891011121316", "preco_venda": 890.00, "estoque": 3},   
            {"nome": "SSD NVMe M.2 1TB", "codigo_barras": "7891011121317", "preco_venda": 340.00, "estoque": 14},
            {"nome": "Fonte ATX 600W 80 Plus", "codigo_barras": "7891011121318", "preco_venda": 290.00, "estoque": 8},
            {"nome": "Monitor Gamer 24' 144Hz", "codigo_barras": "7891011121319", "preco_venda": 950.00, "estoque": 12}
        ]
        
        produtos_objetos = []
        for p in produtos_dados:
            prod = models.Produto(**p)
            db.add(prod)
            produtos_objetos.append(prod)
        db.flush()

        # ==========================================
        # 👥 PASSO 4: MASSA DE DADOS - CLIENTES
        # ==========================================
        print("👥 Injetando base de clientes...")
        clientes_dados = [
            {"nome": "Carlos Henrique Souza", "cpf_cnpj": "123.456.789-00", "email": "carlos.souza@gmail.com", "telefone": "(54) 99652-1122"},
            {"nome": "Ana Maria Medeiros", "cpf_cnpj": "987.654.321-11", "email": "ana.medeiros@hotmail.com", "telefone": "(54) 98114-5566"},
            {"nome": "Tech Soluções LTDA", "cpf_cnpj": "12.345.678/0001-99", "email": "contato@techsolucoes.com.br", "telefone": "(54) 3329-4400"}
        ]
        
        clientes_objetos = []
        for c in clientes_dados:
            cli = models.Cliente(**c)
            db.add(cli)
            clientes_objetos.append(cli)
        db.flush()

        # ==========================================
        # 💰 PASSO 5: HISTÓRICO DE VENDAS E FINANCEIRO (Últimos 30 dias)
        # ==========================================
        print("💰 Injetando vendas e fluxo financeiro variado para testes de filtros...")
        
        formas_pagamento = ["Pix", "Cartão de Crédito", "Boleto", "Dinheiro"]
        status_financeiro = ["Pago", "A Receber"]

        # Uso do timezone.utc moderno para evitar o DeprecationWarning
        agora_utc = datetime.now(timezone.utc).replace(tzinfo=None)

        for i in range(15): 
            cliente = random.choice(clientes_objetos)
            dias_atras = random.randint(0, 30)
            data_retroativa = agora_utc - timedelta(days=dias_atras)
            
            # 1. Cria a Venda Mãe
            nova_venda = models.Venda(
                cliente_id=cliente.id,
                valor_total=0.0, 
                data_venda=data_retroativa
            )
            db.add(nova_venda)
            db.flush()

            # 2. Adiciona de 1 a 3 itens na venda
            produtos_venda = random.sample(produtos_objetos, random.randint(1, 3)) # 💡 Corrigido aqui!
            venda_total = 0.0
            
            for prod in produtos_venda:
                qtd = random.randint(1, 2)
                preco = prod.preco_venda
                venda_total += (qtd * preco)

                item = models.ItemVenda(
                    venda_id=nova_venda.id,
                    produto_id=prod.id,
                    quantidade=qtd,
                    preco_unitario=preco
                )
                db.add(item)
            
            # Atualiza o total real da venda
            nova_venda.valor_total = venda_total
            
            # 3. Cria o correspondente no Fluxo de Caixa (Financeiro)
            status_sorteado = random.choice(status_financeiro)
            forma_sorteada = random.choice(formas_pagamento) if status_sorteado == "Pago" else "Boleto"

            lancamento = models.Financeiro(
                venda_id=nova_venda.id,
                valor=venda_total,
                status=status_sorteado,
                forma_pagamento=forma_sorteada,
                data_lancamento=data_retroativa
            )
            db.add(lancamento)

        # ==========================================
        # 📜 PASSO 6: LOGS DE AUDITORIA SIMULADOS
        # ==========================================
        print("📜 Gerando histórico de logs de auditoria de segurança...")
        logs_dados = [
            {"usuario": usuarios_criados[CargoEnum.ADMINISTRADOR], "acao": "LOGIN", "detalhes": "Administrador realizou login com sucesso via terminal nativo."},
            {"usuario": usuarios_criados[CargoEnum.GERENTE], "acao": "ALTERAR_PRECO", "detalhes": "Gerente alterou margem do produto ID 1 para ajuste de mercado local."},
            {"usuario": usuarios_criados[CargoEnum.VENDEDOR], "acao": "FINALIZAR_VENDA", "detalhes": "Vendedor registrou nova venda balcão no PDV offline."}
        ]

        for log in logs_dados:
            novo_log = models.LogsAuditoria(
                usuario_id=log["usuario"].id,
                acao=log["acao"],
                detalhes=log["detalhes"],
                data_acao=agora_utc - timedelta(hours=random.randint(1, 48))
            )
            db.add(novo_log)

        db.commit()
        print("\n✨ [SUCESSO] O Banco de dados foi completamente limpo e repovoado!")
        print("Perfis prontos para validação comercial e testes de permissões.")

    except Exception as e:
        db.rollback()
        print(f"\n❌ [ERRO] Falha crítica ao popular banco: {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    limpar_e_injetar_dados()