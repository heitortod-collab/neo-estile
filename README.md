# Neo Estilo — Loja de Roupas Online

Loja de roupas online autêntica, moderna e profissional, com **frontend público**, **painel administrativo** e **backend REST** (Node.js + Express + JSON local).

## 📁 Estrutura de pastas

```
neo estilo/
├── package.json              # Dependências e scripts
├── .env                      # Variáveis de ambiente
├── .gitignore
├── README.md                 # Este arquivo
├── backend/
│   ├── server.js             # Servidor Express + Socket.io + todas as rotas
│   └── data/                 # Banco simples em JSON (criado automaticamente)
│       ├── config.json
│       ├── categories.json
│       ├── products.json
│       ├── users.json
│       ├── orders.json
│       ├── leads.json
│       └── social.json
├── frontend/
│   ├── publico/              # Site público
│   │   ├── index.html        # Home
│   │   ├── produto.html      # Detalhe do produto
│   │   ├── loja.html         # Catálogo / listagem (filtro, busca, ordenação)
│   │   ├── carrinho.html     # Sacola
│   │   ├── checkout.html     # Checkout (entrega + pagamento simulado)
│   │   ├── login.html        # Login cliente
│   │   ├── cadastro.html     # Cadastro cliente
│   │   ├── sucesso.html      # Pedido confirmado
│   │   ├── conta.html        # Minha conta (dados + pedidos)
│   │   ├── wishlist.html     # Meus favoritos
│   │   ├── css/style.css     # Design system (variáveis CSS)
│   │   └── js/
│   │       └── common.js     # API, carrinho, auth, wishlist, toast
│   └── admin/                # Painel administrativo (URL separada)
│       ├── login.html        # Login admin
│       ├── dashboard.html    # Dashboard com estatísticas (tempo real)
│       ├── products.html     # CRUD de produtos
│       ├── categories.html   # CRUD de categorias
│       ├── orders.html       # Pedidos e status (tempo real)
│       ├── users.html        # Clientes e histórico
│       ├── settings.html     # Configurações + redes sociais
│       └── leads.html        # Leads / contatos
│       ├── css/style.css
│       └── js/common.js
```

## 🚀 Instalação e execução

Pré-requisitos: Node.js (v16+) e npm.

```bash
# 1. Acesse a pasta do projeto
cd "neo estilo"

# 2. Instale as dependências
npm install

# 3. Inicie o servidor
npm start
```

O servidor ficará disponível em: **http://localhost:3001**

> Se a porta 3001 estiver ocupada, altere `PORT` no arquivo `.env`.

## 🔐 Dados de acesso padrão

### Administrador (painel)
- URL: http://localhost:3001/admin.html
- E-mail: `admin@neoestilo.com`
- Senha: `admin123`

### Cliente de exemplo (site público)
- E-mail: `cliente@exemplo.com`
- Senha: `cliente123`

## ⚙️ Variáveis de ambiente (`.env`)

```env
PORT=3001
JWT_SECRET=neo-estilo-segredo-super-secreto-2024
ADMIN_PASSWORD=admin123
ADMIN_EMAIL=admin@neoestilo.com
APP_URL=http://localhost:3001
```

## 📡 Endpoints da API

### Públicos
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/config` | Configurações da loja + redes sociais |
| GET | `/api/products` | Produtos (filtro categoria, busca, ordenação) |
| GET | `/api/products/:id` | Detalhe do produto |
| GET | `/api/categories` | Categorias ativas |
| POST | `/api/leads` | Capturar lead / newsletter |
| POST | `/api/auth/register` | Cadastro cliente |
| POST | `/api/auth/login` | Login cliente |
| GET | `/api/auth/me` | Dados do cliente logado |
| GET | `/api/orders/me` | Pedidos do cliente logado |
| POST | `/api/orders` | Criar pedido |

### Admin (JWT + role admin)
| Método | Endpoint |
|--------|----------|
| GET/PUT | `/api/admin/settings/:key` |
| GET/POST/PUT/DELETE | `/api/admin/social[/:id]` |
| GET/POST/PUT/DELETE | `/api/admin/categories[/:id]` |
| GET/POST/PUT/DELETE | `/api/admin/products[/:id]` |
| GET/PATCH | `/api/admin/orders[/:id]` |
| GET | `/api/admin/orders/cliente/:id` |
| GET/PATCH/DELETE | `/api/admin/leads[/:id]` |
| GET | `/api/admin/users` |
| GET | `/api/admin/stats` |

## 🔌 Tempo real (Socket.io)

O painel admin utiliza **WebSocket** para receber atualizações instantâneas sem recarregar a página:
- Novo pedido → toast e atualização do dashboard/pedidos
- Pedido alterado (status) → atualização imediata
- Novo lead → notificação no admin
- Novo produto / atualização / exclusão → sincronizado
- Categoria criada/atualizada/excluída → sincronizado
- Configuração alterada → refletida no painel
- Rede social adicionada/alterada → atualizada

## 🎁 Funcionalidades do cliente

- Cadastro e login com persistência de sessão (JWT + localStorage)
- Carrinho persistido em `localStorage` com drawer lateral
- Wishlist (favoritos) com ícone no header
- Página "Minha conta" com dados cadastrais e histórico de pedidos
- Checkout simulado (cartão, Pix, boleto) com página de sucesso

## ✅ Critérios de aceitação

- [x] Site público carrega produtos com imagens e preços
- [x] Filtro por categoria e busca funcionam
- [x] Adicionar produto ao carrinho atualiza ícone e drawer lateral
- [x] Checkout simula finalização e exibe página de sucesso
- [x] Login de cliente funciona e persiste sessão
- [x] Admin acessível via URL separada (`/admin.html`), login protegido
- [x] Admin cria/edita/exclui produto e categoria
- [x] Alterar cor primária no admin reflete no site público (variável CSS)
- [x] Redes sociais cadastradas no admin aparecem no rodapé público
- [x] Pedidos podem ter status alterado pelo admin
- [x] Design responsivo em celular e desktop
- [x] Atualizações de status em tempo real via WebSocket

## 🛠 Observações

- O banco de dados é um conjunto de arquivos JSON em `backend/data/`, ideal para desenvolvimento.
- O carrinho e wishlist são persistidos em `localStorage`.
- Imagens usam placeholders do Unsplash; substitua pelas reais no painel admin.
- E-mail (Nodemailer) preparado para ser integrado nas rotas de pedido/lead.
