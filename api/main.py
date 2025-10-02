from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, date
import json
import os
from pathlib import Path

# Inicializa a aplicação FastAPI
app = FastAPI(
    title="Controle Financeiro Familiar API",
    description="API para gerenciamento de transações financeiras familiares",
    version="1.0.0"
)

# Configuração CORS para permitir requisições do frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Em produção, especifique os domínios permitidos
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Modelos Pydantic
class Usuario(BaseModel):
    nome: str
    tipo: str  # 'meuUsuario' ou 'esposaUsuario'

class TransacaoCreate(BaseModel):
    tipo: str = Field(..., regex="^(receita|despesa)$")
    descricao: str = Field(..., min_length=1, max_length=200)
    valor: float = Field(..., gt=0)
    categoria: str = Field(..., min_length=1, max_length=100)
    data: date
    usuario: str = Field(..., min_length=1, max_length=100)

class TransacaoResponse(TransacaoCreate):
    id: int
    timestamp: datetime

class TransacaoUpdate(BaseModel):
    tipo: Optional[str] = Field(None, regex="^(receita|despesa)$")
    descricao: Optional[str] = Field(None, min_length=1, max_length=200)
    valor: Optional[float] = Field(None, gt=0)
    categoria: Optional[str] = Field(None, min_length=1, max_length=100)
    data: Optional[date] = None

class LoginRequest(BaseModel):
    usuario: str
    senha: str

class LoginResponse(BaseModel):
    sucesso: bool
    usuario: Optional[Usuario] = None
    mensagem: str

class ResumoFinanceiro(BaseModel):
    total_receitas: float
    total_despesas: float
    saldo: float
    total_transacoes: int

# Dados em memória (em produção, usar banco de dados)
transacoes_db = []
usuarios_db = {
    'meuUsuario': {
        'nome': 'Eliel',
        'senha': 'eliel123',
        'tipo': 'meuUsuario'
    },
    'esposaUsuario': {
        'nome': 'Adna',
        'senha': 'adna123',
        'tipo': 'esposaUsuario'
    }
}

# Categorias disponíveis
CATEGORIAS = {
    "receita": [
        "Salário",
        "Freelance",
        "Investimentos",
        "Vendas",
        "Outros"
    ],
    "despesa": [
        "Alimentação",
        "Transporte",
        "Moradia",
        "Saúde",
        "Educação",
        "Lazer",
        "Roupas",
        "Contas",
        "Outros"
    ]
}

# Função para gerar ID único
def gerar_id():
    return max([t.get('id', 0) for t in transacoes_db], default=0) + 1

# Endpoints da API

@app.get("/")
async def root():
    """Endpoint raiz da API"""
    return {
        "message": "API do Controle Financeiro Familiar",
        "version": "1.0.0",
        "docs": "/docs"
    }

@app.post("/auth/login", response_model=LoginResponse)
async def login(login_data: LoginRequest):
    """Endpoint para autenticação de usuários"""
    usuario_info = usuarios_db.get(login_data.usuario)
    
    if not usuario_info:
        return LoginResponse(
            sucesso=False,
            mensagem="Usuário não encontrado"
        )
    
    if usuario_info['senha'] != login_data.senha:
        return LoginResponse(
            sucesso=False,
            mensagem="Senha incorreta"
        )
    
    return LoginResponse(
        sucesso=True,
        usuario=Usuario(
            nome=usuario_info['nome'],
            tipo=usuario_info['tipo']
        ),
        mensagem="Login realizado com sucesso"
    )

@app.get("/categorias")
async def obter_categorias():
    """Retorna as categorias disponíveis"""
    return CATEGORIAS

@app.get("/transacoes", response_model=List[TransacaoResponse])
async def listar_transacoes(
    tipo: Optional[str] = None,
    usuario: Optional[str] = None,
    limite: Optional[int] = None
):
    """Lista todas as transações com filtros opcionais"""
    transacoes_filtradas = transacoes_db.copy()
    
    if tipo:
        transacoes_filtradas = [t for t in transacoes_filtradas if t['tipo'] == tipo]
    
    if usuario:
        transacoes_filtradas = [t for t in transacoes_filtradas if t['usuario'] == usuario]
    
    # Ordena por data (mais recente primeiro)
    transacoes_filtradas.sort(key=lambda x: x['timestamp'], reverse=True)
    
    if limite:
        transacoes_filtradas = transacoes_filtradas[:limite]
    
    return transacoes_filtradas

@app.post("/transacoes", response_model=TransacaoResponse)
async def criar_transacao(transacao: TransacaoCreate):
    """Cria uma nova transação"""
    # Valida se a categoria existe para o tipo especificado
    if transacao.categoria not in CATEGORIAS.get(transacao.tipo, []):
        raise HTTPException(
            status_code=400,
            detail=f"Categoria '{transacao.categoria}' não é válida para o tipo '{transacao.tipo}'"
        )
    
    nova_transacao = {
        "id": gerar_id(),
        "tipo": transacao.tipo,
        "descricao": transacao.descricao,
        "valor": transacao.valor,
        "categoria": transacao.categoria,
        "data": transacao.data.isoformat(),
        "usuario": transacao.usuario,
        "timestamp": datetime.now().isoformat()
    }
    
    transacoes_db.append(nova_transacao)
    
    return TransacaoResponse(**nova_transacao, timestamp=datetime.fromisoformat(nova_transacao['timestamp']))

@app.get("/transacoes/{transacao_id}", response_model=TransacaoResponse)
async def obter_transacao(transacao_id: int):
    """Obtém uma transação específica pelo ID"""
    transacao = next((t for t in transacoes_db if t['id'] == transacao_id), None)
    
    if not transacao:
        raise HTTPException(status_code=404, detail="Transação não encontrada")
    
    return TransacaoResponse(**transacao, timestamp=datetime.fromisoformat(transacao['timestamp']))

@app.put("/transacoes/{transacao_id}", response_model=TransacaoResponse)
async def atualizar_transacao(transacao_id: int, transacao_update: TransacaoUpdate):
    """Atualiza uma transação existente"""
    transacao = next((t for t in transacoes_db if t['id'] == transacao_id), None)
    
    if not transacao:
        raise HTTPException(status_code=404, detail="Transação não encontrada")
    
    # Atualiza apenas os campos fornecidos
    update_data = transacao_update.dict(exclude_unset=True)
    
    # Valida categoria se tipo foi alterado
    novo_tipo = update_data.get('tipo', transacao['tipo'])
    nova_categoria = update_data.get('categoria', transacao['categoria'])
    
    if nova_categoria not in CATEGORIAS.get(novo_tipo, []):
        raise HTTPException(
            status_code=400,
            detail=f"Categoria '{nova_categoria}' não é válida para o tipo '{novo_tipo}'"
        )
    
    for campo, valor in update_data.items():
        if campo == 'data' and valor:
            transacao[campo] = valor.isoformat()
        else:
            transacao[campo] = valor
    
    return TransacaoResponse(**transacao, timestamp=datetime.fromisoformat(transacao['timestamp']))

@app.delete("/transacoes/{transacao_id}")
async def deletar_transacao(transacao_id: int):
    """Remove uma transação"""
    global transacoes_db
    transacao = next((t for t in transacoes_db if t['id'] == transacao_id), None)
    
    if not transacao:
        raise HTTPException(status_code=404, detail="Transação não encontrada")
    
    transacoes_db = [t for t in transacoes_db if t['id'] != transacao_id]
    
    return {"message": "Transação removida com sucesso"}

@app.delete("/transacoes")
async def limpar_todas_transacoes():
    """Remove todas as transações"""
    global transacoes_db
    total_removidas = len(transacoes_db)
    transacoes_db = []
    
    return {"message": f"{total_removidas} transações removidas com sucesso"}

@app.get("/resumo", response_model=ResumoFinanceiro)
async def obter_resumo_financeiro(usuario: Optional[str] = None):
    """Obtém resumo financeiro (receitas, despesas, saldo)"""
    transacoes_filtradas = transacoes_db
    
    if usuario:
        transacoes_filtradas = [t for t in transacoes_db if t['usuario'] == usuario]
    
    total_receitas = sum(t['valor'] for t in transacoes_filtradas if t['tipo'] == 'receita')
    total_despesas = sum(t['valor'] for t in transacoes_filtradas if t['tipo'] == 'despesa')
    saldo = total_receitas - total_despesas
    total_transacoes = len(transacoes_filtradas)
    
    return ResumoFinanceiro(
        total_receitas=total_receitas,
        total_despesas=total_despesas,
        saldo=saldo,
        total_transacoes=total_transacoes
    )

@app.get("/health")
async def health_check():
    """Endpoint para verificação de saúde da API"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "total_transacoes": len(transacoes_db)
    }

# Endpoint para desenvolvimento - popular dados de exemplo
@app.post("/dev/popular-dados")
async def popular_dados_exemplo():
    """Popula a base com dados de exemplo (apenas para desenvolvimento)"""
    global transacoes_db
    
    dados_exemplo = [
        {
            "id": 1,
            "tipo": "receita",
            "descricao": "Salário Eliel",
            "valor": 5000.00,
            "categoria": "Salário",
            "data": "2024-10-01",
            "usuario": "Eliel",
            "timestamp": datetime.now().isoformat()
        },
        {
            "id": 2,
            "tipo": "receita",
            "descricao": "Salário Adna",
            "valor": 4500.00,
            "categoria": "Salário",
            "data": "2024-10-01",
            "usuario": "Adna",
            "timestamp": datetime.now().isoformat()
        },
        {
            "id": 3,
            "tipo": "despesa",
            "descricao": "Supermercado",
            "valor": 800.00,
            "categoria": "Alimentação",
            "data": "2024-10-02",
            "usuario": "Eliel",
            "timestamp": datetime.now().isoformat()
        },
        {
            "id": 4,
            "tipo": "despesa",
            "descricao": "Conta de Luz",
            "valor": 250.00,
            "categoria": "Contas",
            "data": "2024-10-03",
            "usuario": "Adna",
            "timestamp": datetime.now().isoformat()
        }
    ]
    
    transacoes_db.extend(dados_exemplo)
    
    return {"message": f"{len(dados_exemplo)} transações de exemplo adicionadas"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
