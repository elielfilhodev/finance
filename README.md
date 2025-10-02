# 💰 Controle Financeiro Familiar

Sistema completo de controle financeiro para a família Eliel & Adna, com frontend em HTML/CSS/JavaScript e backend em Python FastAPI.

## 🚀 Funcionalidades

### Frontend
- ✅ Sistema de login para Eliel e Adna
- ✅ Dashboard com resumo financeiro
- ✅ Adicionar receitas e despesas
- ✅ Categorização de transações
- ✅ Visualização de transações recentes
- ✅ Tabela completa de transações
- ✅ Remoção de transações
- ✅ Interface responsiva com Bootstrap

### Backend (API)
- ✅ API REST com FastAPI
- ✅ Autenticação de usuários
- ✅ CRUD completo de transações
- ✅ Cálculo automático de resumo financeiro
- ✅ Validação de dados com Pydantic
- ✅ Documentação automática (Swagger)
- ✅ Modo híbrido (funciona com ou sem API)

## 🛠️ Tecnologias

- **Frontend**: HTML5, CSS3, JavaScript, Bootstrap 5
- **Backend**: Python, FastAPI, Pydantic
- **Deploy**: Vercel (frontend + backend)
- **Armazenamento**: Em memória (API) + localStorage (fallback)

## 📁 Estrutura do Projeto

```
eliel-adn/
├── index.html              # Página de login
├── dashboard.html          # Dashboard principal
├── js/
│   ├── main.js            # Lógica de login
│   ├── dashboard.js       # Lógica do dashboard
│   └── api.js             # Cliente da API + modo híbrido
├── styles/
│   └── main.css           # Estilos customizados
├── api/
│   ├── main.py            # API FastAPI
│   └── requirements.txt   # Dependências Python
├── vercel.json            # Configuração do Vercel
└── README.md              # Este arquivo
```

## 🚀 Deploy no Vercel

### 1. Preparação
```bash
# Clone o repositório
git clone <seu-repositorio>
cd eliel-adn

# Instale as dependências Python localmente (opcional, para teste)
cd api
pip install -r requirements.txt
cd ..
```

### 2. Deploy Automático
1. Conecte seu repositório ao Vercel
2. O Vercel detectará automaticamente:
   - Frontend estático (HTML/CSS/JS)
   - Backend Python (FastAPI)
3. Deploy será feito automaticamente

### 3. URLs após Deploy
- **Frontend**: `https://seu-projeto.vercel.app`
- **API**: `https://seu-projeto.vercel.app/api`
- **Documentação**: `https://seu-projeto.vercel.app/api/docs`

## 🧪 Teste Local

### Frontend
```bash
# Abra index.html em um servidor local
# Exemplo com Python:
python -m http.server 8080

# Acesse: http://localhost:8080
```

### Backend
```bash
cd api
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# API: http://localhost:8000
# Docs: http://localhost:8000/docs
```

## 👥 Credenciais de Login

- **Eliel**: usuário `meuUsuario`, senha `eliel123`
- **Adna**: usuário `esposaUsuario`, senha `adna123`

## 📊 Endpoints da API

### Autenticação
- `POST /auth/login` - Login de usuário

### Transações
- `GET /transacoes` - Listar transações
- `POST /transacoes` - Criar transação
- `GET /transacoes/{id}` - Obter transação
- `PUT /transacoes/{id}` - Atualizar transação
- `DELETE /transacoes/{id}` - Remover transação
- `DELETE /transacoes` - Limpar todas

### Utilitários
- `GET /resumo` - Resumo financeiro
- `GET /categorias` - Categorias disponíveis
- `GET /health` - Status da API
- `POST /dev/popular-dados` - Dados de exemplo

## 🔄 Modo Híbrido

O sistema funciona em **modo híbrido**:
- **Online**: Usa a API para persistência
- **Offline**: Usa localStorage como fallback
- **Sincronização**: Automática quando a API está disponível

## 🎨 Personalização

### Cores e Estilos
Edite `styles/main.css` para personalizar a aparência.

### Categorias
Modifique as categorias em `api/main.py` na variável `CATEGORIAS`.

### Usuários
Adicione novos usuários em `api/main.py` na variável `usuarios_db`.

## 📈 Próximos Passos

- [ ] Banco de dados persistente (PostgreSQL)
- [ ] Gráficos e relatórios
- [ ] Exportação de dados (CSV/PDF)
- [ ] Notificações de gastos
- [ ] Metas financeiras
- [ ] Categorias personalizadas
- [ ] Múltiplas contas

## 🐛 Solução de Problemas

### API não conecta
- Verifique se o backend está rodando
- Confirme as URLs no arquivo `js/api.js`
- O sistema funcionará em modo offline automaticamente

### Dados não salvam
- Verifique o console do navegador
- Confirme se localStorage está habilitado
- Teste os endpoints da API em `/docs`

## 📞 Suporte

Para dúvidas ou problemas, verifique:
1. Console do navegador (F12)
2. Logs do Vercel
3. Documentação da API em `/api/docs`

---

**Desenvolvido com ❤️ para a família Eliel & Adna**
