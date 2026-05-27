from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.orm import Session
from io import BytesIO
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
import models
import schemas 
import security
from database import get_db

# Bloqueia o arquivo INTEIRO para Vendedores direto no Router Principal
router = APIRouter(
    prefix="/financeiro", 
    tags=["Financeiro"],
    dependencies=[Depends(security.ExigirCargo(["ADMINISTRADOR", "GERENTE"]))]
)

# ==========================================
# 📊 LISTAR LANÇAMENTOS FINANCEIROS
# ==========================================
@router.get("/", response_model=list[schemas.FinanceiroResponse])
def listar_movimentacoes(db: Session = Depends(get_db)):
    return db.query(models.Financeiro).all()


# ==========================================
# 📄 EXPORTAR FINANCEIRO PARA EXCEL (.XLSX)
# ==========================================
# 💡 Movido para cima para garantir prioridade de rota estática antes dos IDs dinâmicos
@router.get("/exportar")
def exportar_financeiro_excel(db: Session = Depends(get_db)):
    try:
        # 1. Busca todos os lançamentos
        lancamentos = db.query(models.Financeiro).all()
        
        if not lancamentos:
            raise HTTPException(status_code=404, detail="Não há lançamentos financeiros para exportar.")

        # 2. Inicializa o arquivo do Excel em memória
        wb = Workbook()
        ws = wb.active
        ws.title = "Fluxo de Caixa"

        # 3. Estilização do Relatório (Design limpo para apresentação)
        fonte_titulo = Font(name="Arial", size=12, bold=True, color="FFFFFF")
        
        # Cor azul corporativa para o cabeçalho
        preenchimento_titulo = PatternFill(start_color="1E3A8A", end_color="1E3A8A", fill_type="solid")
        alinhamento_centro = Alignment(horizontal="center", vertical="center")

        # Definir os Cabeçalhos da Planilha
        cabecalhos = ["ID Lançamento", "ID Venda", "Valor (R$)", "Status", "Forma de Pagamento", "Data de Lançamento"]
        ws.append(cabecalhos)

        # Aplica os estilos na linha do cabeçalho
        for celula in ws[1]:
            celula.font = fonte_titulo
            celula.fill = preenchimento_titulo
            celula.alignment = alinhamento_centro

        # 4. Alimenta as linhas com os dados do banco de dados
        for item in lancamentos:
            data_formatada = item.data_lancamento.strftime("%d/%m/%Y %H:%M") if item.data_lancamento else ""
            
            linha = [
                item.id,
                item.venda_id,
                float(item.valor) if item.valor else 0.0, # Garante tipo numérico nativo para o Excel operar fórmulas
                item.status,
                item.forma_pagamento,
                data_formatada
            ]
            ws.append(linha)

        # Ajusta automaticamente a largura das colunas baseando-se no tamanho do texto
        for col in ws.columns:
            max_len = max(len(str(cell.value or '')) for cell in col)
            col_letter = col[0].column_letter
            ws.column_dimensions[col_letter].width = max(max_len + 3, 12)

        # 5. Salva o arquivo em um buffer de memória bytes
        stream = BytesIO()
        wb.save(stream)
        conteudo_bytes = stream.getvalue()
        stream.close()

        # 6. Retorna os bytes puros com o media_type correto para o Tauri v2 receber via ArrayBuffer
        return Response(
            content=conteudo_bytes,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": "attachment; filename=relatorio_financeiro.xlsx",
                "Access-Control-Expose-Headers": "Content-Disposition" # Permite que o front-end leia metadados se necessário
            }
        )
        
    except Exception as e:
        # Se estourar qualquer erro na geração da planilha, você verá o log exato no terminal do Python
        print(f"❌ ERRO CRÍTICO NA GERAÇÃO DO EXCEL: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, 
            detail=f"Erro interno no servidor ao gerar planilha: {str(e)}"
        )


# ==========================================
# 🔄 ALTERAR STATUS (Dando Baixa no Front-end)
# ==========================================
@router.put("/{id}/pago", response_model=schemas.FinanceiroResponse)
def confirmar_pagamento(id: int, db: Session = Depends(get_db)):
    lancamento = db.query(models.Financeiro).filter(models.Financeiro.id == id).first()
    if not lancamento:
        raise HTTPException(status_code=404, detail="Lançamento financeiro não encontrado.")
        
    lancamento.status = "Pago"
    db.commit()
    db.refresh(lancamento)
    return lancamento