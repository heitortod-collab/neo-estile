const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'neo-estilo-dev-secret';

// Login com o Google (OAuth 2.0)
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const BASE_URL = (process.env.APP_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
const GOOGLE_REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || BASE_URL + '/api/auth/google/callback';
const googleConfigurado = Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET);

const DATA_DIR = path.join(__dirname, 'data');
// Garante que a pasta existe (em servidor novo ela pode não vir no repositório).
fs.mkdirSync(DATA_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// Utilitários de persistência em arquivos JSON (banco simples para desenvolvimento)
// ---------------------------------------------------------------------------
function readJSON(file) {
  const p = path.join(DATA_DIR, file);
  if (!fs.existsSync(p)) return [];
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch (e) {
    return [];
  }
}
function writeJSON(file, data) {
  fs.writeFileSync(path.join(DATA_DIR, file), JSON.stringify(data, null, 2));
}

// Coleções
let config = readJSON('config.json');
let categories = readJSON('categories.json');
let products = readJSON('products.json');
let users = readJSON('users.json');
let orders = readJSON('orders.json');
let leads = readJSON('leads.json');
let social = readJSON('social.json');
let feedbacks = readJSON('feedbacks.json');

function configToObject() {
  const obj = {};
  config.forEach((c) => { obj[c.chave] = c.valor; });
  return obj;
}

// ---------------------------------------------------------------------------
// Semente inicial (dados de exemplo)
// ---------------------------------------------------------------------------
function seed() {
  let changed = false;

  if (config.length === 0) {
    config = [
      { chave: 'nome_loja', valor: 'Neo Estilo', rotulo: 'Nome da loja' },
      { chave: 'slogan', valor: 'Elegância em cada detalhe.', rotulo: 'Slogan / Descrição' },
      { chave: 'cor_primaria', valor: '#b91c50', rotulo: 'Cor primária' },
      { chave: 'cor_secundaria', valor: '#f3e9d9', rotulo: 'Cor secundária' },
      { chave: 'email_contato', valor: 'contato@neoestilo.com.br', rotulo: 'E-mail de contato' },
      { chave: 'telefone_whatsapp', valor: '+55 11 99999-9999', rotulo: 'Telefone / WhatsApp' },
      { chave: 'frete_gratis_valor', valor: '200', rotulo: 'Valor mínimo para frete grátis' },
    ];
    writeJSON('config.json', config);
    changed = true;
  }

  if (categories.length === 0) {
    categories = [
      { id: 'c1', nome: 'Vestidos', slug: 'vestidos', ativo: true },
      { id: 'c2', nome: 'Blusas', slug: 'blusas', ativo: true },
      { id: 'c3', nome: 'Calças', slug: 'calcas', ativo: true },
      { id: 'c4', nome: 'Saias', slug: 'saias', ativo: true },
      { id: 'c5', nome: 'Acessórios', slug: 'acessorios', ativo: false },
    ];
    writeJSON('categories.json', categories);
    changed = true;
  }

  if (products.length === 0) {
    products = [
      {
        id: 'p1', nome: 'Vestido Midi Seda Fluida', categoria: 'Vestidos',
        preco: 499.90, precoAntigo: 699.90, estoque: 12,
        descricao: 'Vestido midi em seda fluida com caimento impecável, ideal para ocasiões especiais. Forro interno e fechamento invisível nas costas.',
        cores: ['Preto', 'Verde Esmeralda', 'Rosa Antigo'], tamanhos: ['P', 'M', 'G'],
        imagens: [
          'https://images.unsplash.com/photo-1595777457582-25e7d9a4db6b?w=800&q=80',
          'https://images.unsplash.com/photo-1609594077081-e08c8766c6e3?w=800&q=80'
        ],
        tag: 'Lançamento', ativo: true, criadoEm: new Date().toISOString()
      },
      {
        id: 'p2', nome: 'Blusa de Linho Off-white', categoria: 'Blusas',
        preco: 249.00, precoAntigo: null, estoque: 8,
        descricao: 'Blusa de linho puro na cor off-white, manga bufante levemente volumosa e gola redonda.',
        cores: ['Off-white', 'Bege', 'Azul Marinho'], tamanhos: ['P', 'M', 'G', 'GG'],
        imagens: ['https://images.unsplash.com/photo-1594634341778-372c6d5282c0?w=800&q=80'],
        tag: null, ativo: true, criadoEm: new Date().toISOString()
      },
      {
        id: 'p3', nome: 'Calça Alfaiataria Preta', categoria: 'Calças',
        preco: 389.00, precoAntigo: 459.00, estoque: 15,
        descricao: 'Calça de alfaiataria em tecido encorpado, cintura alta e corte reto.',
        cores: ['Preto', 'Cinza Chumbo'], tamanhos: ['P', 'M', 'G'],
        imagens: ['https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800&q=80'],
        tag: 'Promoção', ativo: true, criadoEm: new Date().toISOString()
      },
      {
        id: 'p4', nome: 'Saia Midi Plissada Verde', categoria: 'Saias',
        preco: 279.00, precoAntigo: null, estoque: 6,
        descricao: 'Saia midi plissada em verde esmeralda, leve movimento e elástico na cintura.',
        cores: ['Verde Esmeralda'], tamanhos: ['P', 'M', 'G'],
        imagens: ['https://images.unsplash.com/photo-1583387500122-b55382c8a0a1?w=800&q=80'],
        tag: null, ativo: true, criadoEm: new Date().toISOString()
      },
      {
        id: 'p5', nome: 'Vestido Longo Estampa Tropical', categoria: 'Vestidos',
        preco: 549.00, precoAntigo: null, estoque: 4,
        descricao: 'Vestido longo com estampa tropical exclusiva, alças finas e decote em V.',
        cores: ['Verde/Terra', 'Azul/Índigo'], tamanhos: ['P', 'M', 'G'],
        imagens: ['https://images.unsplash.com/photo-1515886657617-9e36235a5849?w=800&q=80'],
        tag: 'Lançamento', ativo: true, criadoEm: new Date().toISOString()
      },
      {
        id: 'p6', nome: 'Blusa de Gola Alta Canelada', categoria: 'Blusas',
        preco: 189.00, precoAntigo: 229.00, estoque: 20,
        descricao: 'Blusa de gola alta em malha canelada macia. Modelagem justa.',
        cores: ['Preto', 'Branco', 'Marrom'], tamanhos: ['P', 'M', 'G'],
        imagens: ['https://images.unsplash.com/photo-1520975675379-93780606f58c?w=800&q=80'],
        tag: 'Promoção', ativo: true, criadoEm: new Date().toISOString()
      },
      {
        id: 'p8', nome: 'Vestido Mini Preto Básico', categoria: 'Vestidos',
        preco: 299.00, precoAntigo: null, estoque: 14,
        descricao: 'O clássico vestido preto nunca sai de moda.',
        cores: ['Preto'], tamanhos: ['P', 'M', 'G'],
        imagens: ['https://images.unsplash.com/photo-1572754423748-f39033997b40?w=800&q=80'],
        tag: null, ativo: true, criadoEm: new Date().toISOString()
      }
    ];
    writeJSON('products.json', products);
    changed = true;
  }

  if (users.length === 0) {
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@neoestilo.com';
    users = [
      {
        id: 'u1', nome: 'Administrador', email: adminEmail,
        senha: bcrypt.hashSync(adminPassword, 10), papel: 'admin', criadoEm: new Date().toISOString()
      },
      {
        id: 'u2', nome: 'Cliente Exemplo', email: 'cliente@exemplo.com',
        senha: bcrypt.hashSync('cliente123', 10), papel: 'cliente', criadoEm: new Date().toISOString()
      }
    ];
    writeJSON('users.json', users);
    changed = true;
  }

  if (social.length === 0) {
    social = [
      { id: 's1', icone: 'Instagram', nome: 'Instagram', url: 'https://instagram.com/neoestilo', ativo: true },
      { id: 's2', icone: 'Facebook', nome: 'Facebook', url: 'https://facebook.com/neoestilo', ativo: true },
      { id: 's3', icone: 'WhatsApp', nome: 'WhatsApp', url: 'https://wa.me/5511999999999', ativo: true }
    ];
    writeJSON('social.json', social);
    changed = true;
  }

  if (feedbacks.length === 0) {
    feedbacks = [
      {
        id: 'f1', nome: 'Mariana S.', cidade: 'São Paulo, SP', nota: 5,
        mensagem: 'A qualidade dos tecidos surpreende. O vestido midi cai perfeitamente e recebi muitos elogios.',
        produtoId: null, aprovado: true, criadoEm: new Date(Date.now() - 86400000 * 12).toISOString()
      },
      {
        id: 'f2', nome: 'Fernanda L.', cidade: 'Rio de Janeiro, RJ', nota: 5,
        mensagem: 'Entrega rápida, embalagem impecável e o atendimento via WhatsApp é excelente.',
        produtoId: null, aprovado: true, criadoEm: new Date(Date.now() - 86400000 * 8).toISOString()
      },
      {
        id: 'f3', nome: 'Camila T.', cidade: 'Belo Horizonte, MG', nota: 4,
        mensagem: 'Peças atemporais que não saem de moda. Já é a minha loja de confiança.',
        produtoId: null, aprovado: true, criadoEm: new Date(Date.now() - 86400000 * 3).toISOString()
      }
    ];
    writeJSON('feedbacks.json', feedbacks);
    changed = true;
  }

  if (changed) console.log('✅ Dados iniciais (seed) criados.');
}

// ---------------------------------------------------------------------------
// Middlewares
// ---------------------------------------------------------------------------
app.use(cors());
app.use(express.json());

// Middleware para forçar UTF-8 em respostas HTML (corrige caracteres especiais)
app.use((req, res, next) => {
  const isHtml = req.url.endsWith('.html') || req.url === '/' || req.url.endsWith('.css');
  if (isHtml) {
    res.set('Content-Type', 'text/html; charset=utf-8');
  }
  next();
});

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ erro: 'Token não fornecido' });
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ erro: 'Token inválido ou expirado' });
    req.user = user;
    next();
  });
}
function requireAdmin(req, res, next) {
  if (!req.user || req.user.papel !== 'admin') return res.status(403).json({ erro: 'Acesso restrito a administradores' });
  next();
}

// ---------------------------------------------------------------------------
// Rotas Públicas
// ---------------------------------------------------------------------------
app.get('/api/config', (req, res) => {
  const cfg = configToObject();
  res.json({
    ...cfg,
    social: social.filter(s => s.ativo).map(s => ({ icone: s.icone, nome: s.nome, url: s.url }))
  });
});

app.get('/api/products', (req, res) => {
  const { categoria, busca, ordenacao } = req.query;
  const catAtivos = categories.filter(c => c.ativo).map(c => c.nome);
  let lista = products.filter(p => p.ativo && catAtivos.includes(p.categoria));
  if (categoria) lista = lista.filter(p => p.categoria === categoria);
  if (busca) {
    const b = busca.toLowerCase();
    lista = lista.filter(p => p.nome.toLowerCase().includes(b));
  }
  if (ordenacao === 'menor-preco') lista.sort((a, b) => (a.precoPromocional || a.preco) - (b.precoPromocional || b.preco));
  else if (ordenacao === 'maior-preco') lista.sort((a, b) => (b.precoPromocional || b.preco) - (a.precoPromocional || a.preco));
  else if (ordenacao === 'az') lista.sort((a, b) => a.nome.localeCompare(b.nome));
  else lista.sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm));
  res.json(lista);
});

app.get('/api/products/:id', (req, res) => {
  const catAtivos = categories.filter(c => c.ativo).map(c => c.nome);
  const p = products.find(x => x.id === req.params.id && x.ativo && catAtivos.includes(x.categoria));
  if (!p) return res.status(404).json({ erro: 'Produto não encontrado' });
  res.json(p);
});

app.get('/api/categories', (req, res) => {
  res.json(categories.filter(c => c.ativo));
});

// ---------------------------------------------------------------------------
// Feedbacks (opiniões de clientes sobre as peças)
// ---------------------------------------------------------------------------
function feedbacksAprovados() {
  return [...feedbacks]
    .filter(f => f.aprovado)
    .sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm))
    .map(f => {
      const p = products.find(x => x.id === f.produtoId);
      return {
        id: f.id, nome: f.nome, cidade: f.cidade, nota: f.nota, mensagem: f.mensagem,
        produtoId: f.produtoId || null, produtoNome: p ? p.nome : null, criadoEm: f.criadoEm
      };
    });
}

app.get('/api/feedbacks', (req, res) => {
  res.json(feedbacksAprovados());
});

app.post('/api/feedbacks', (req, res) => {
  const { nome, cidade, nota, mensagem, produtoId } = req.body;
  if (!nome || !mensagem) return res.status(400).json({ erro: 'Nome e mensagem são obrigatórios' });
  const n = Number(nota);
  if (!n || n < 1 || n > 5) return res.status(400).json({ erro: 'A nota deve ser de 1 a 5' });
  if (String(mensagem).trim().length < 10) return res.status(400).json({ erro: 'Escreva pelo menos 10 caracteres' });
  const item = {
    id: uuidv4(), nome: String(nome).trim().slice(0, 80),
    cidade: String(cidade || '').trim().slice(0, 80),
    nota: n, mensagem: String(mensagem).trim().slice(0, 500),
    produtoId: produtoId && products.some(p => p.id === produtoId) ? produtoId : null,
    aprovado: false, criadoEm: new Date().toISOString()
  };
  feedbacks.push(item);
  writeJSON('feedbacks.json', feedbacks);
  io.emit('feedback-novo', item);
  res.status(201).json({ mensagem: 'Feedback enviado. Obrigado pela sua opinião!', feedback: { id: item.id } });
});

app.post('/api/leads', (req, res) => {
  const { nome, email, telefone, whatsapp, interesse, mensagem } = req.body;
  if (!nome || !email) return res.status(400).json({ erro: 'Nome e e-mail são obrigatórios' });
  const lead = {
    id: uuidv4(), nome, email, telefone: telefone || '', whatsapp: whatsapp || '',
    interesse: interesse || '', mensagem: mensagem || '', status: 'novo', criadoEm: new Date().toISOString()
  };
  leads.push(lead);
  writeJSON('leads.json', leads);
  io.emit('novo-lead', lead);
  res.status(201).json({ mensagem: 'Lead cadastrado com sucesso', lead });
});

app.post('/api/auth/register', (req, res) => {
  const { nome, email, senha } = req.body;
  if (!nome || !email || !senha) return res.status(400).json({ erro: 'Nome, e-mail e senha são obrigatórios' });
  if (senha.length < 6) return res.status(400).json({ erro: 'A senha deve ter pelo menos 6 caracteres' });
  if (users.find(u => u.email === email)) return res.status(409).json({ erro: 'E-mail já cadastrado' });
  const user = {
    id: uuidv4(), nome, email, senha: bcrypt.hashSync(senha, 10), papel: 'cliente', criadoEm: new Date().toISOString()
  };
  users.push(user);
  writeJSON('users.json', users);
  const token = jwt.sign({ id: user.id, nome: user.nome, email: user.email, papel: user.papel }, JWT_SECRET, { expiresIn: '7d' });
  res.status(201).json({ token, user: { id: user.id, nome: user.nome, email: user.email, papel: user.papel } });
});

app.post('/api/auth/login', (req, res) => {
  const { email, senha } = req.body;
  if (!email || !senha) return res.status(400).json({ erro: 'E-mail e senha são obrigatórios' });
  const user = users.find(u => u.email === email);
  if (!user || !user.senha || !bcrypt.compareSync(senha, user.senha)) return res.status(401).json({ erro: 'Credenciais inválidas' });
  const token = jwt.sign({ id: user.id, nome: user.nome, email: user.email, papel: user.papel }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, nome: user.nome, email: user.email, papel: user.papel } });
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
  const user = users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ erro: 'Usuário não encontrado' });
  res.json({ id: user.id, nome: user.nome, email: user.email, papel: user.papel, criadoEm: user.criadoEm });
});

// ---------------------------------------------------------------------------
// Login com o Google
// ---------------------------------------------------------------------------
function falhaGoogle(res, motivo) {
  return res.redirect('/login.html?google=erro&motivo=' + encodeURIComponent(motivo));
}

app.get('/api/auth/google/status', (req, res) => {
  res.json({ configurado: googleConfigurado });
});

app.get('/api/auth/google', (req, res) => {
  if (!googleConfigurado) return res.redirect('/login.html?google=nao-configurado');
  const state = jwt.sign({ tipo: 'google-oauth' }, JWT_SECRET, { expiresIn: '10m' });
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: GOOGLE_REDIRECT_URI,
    response_type: 'code',
    scope: 'openid email profile',
    state: state,
    prompt: 'select_account'
  });
  res.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + params.toString());
});

app.get('/api/auth/google/callback', async (req, res) => {
  const { code, state } = req.query;
  if (!googleConfigurado) return res.redirect('/login.html?google=nao-configurado');
  if (!code) return falhaGoogle(res, 'Login cancelado no Google');
  try {
    jwt.verify(String(state || ''), JWT_SECRET);
  } catch (e) {
    return falhaGoogle(res, 'Sessão do Google expirada. Tente de novo.');
  }
  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: GOOGLE_REDIRECT_URI,
        grant_type: 'authorization_code'
      })
    });
    const tokens = await tokenRes.json();
    if (!tokenRes.ok || !tokens.access_token) return falhaGoogle(res, 'O Google não confirmou o login');

    const infoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: 'Bearer ' + tokens.access_token }
    });
    const info = await infoRes.json();
    if (!infoRes.ok || !info.email) return falhaGoogle(res, 'A conta do Google não tem e-mail');
    if (info.email_verified === false) return falhaGoogle(res, 'Confirme seu e-mail no Google primeiro');

    const email = String(info.email).toLowerCase();
    let user = users.find(u => u.googleId === info.sub) || users.find(u => String(u.email).toLowerCase() === email);
    if (!user) {
      user = {
        id: uuidv4(), nome: info.name || email.split('@')[0], email: email, senha: null,
        googleId: info.sub, avatar: info.picture || null, papel: 'cliente', criadoEm: new Date().toISOString()
      };
      users.push(user);
    } else {
      user.googleId = info.sub;
      if (info.picture) user.avatar = info.picture;
    }
    writeJSON('users.json', users);

    const token = jwt.sign({ id: user.id, nome: user.nome, email: user.email, papel: user.papel }, JWT_SECRET, { expiresIn: '7d' });
    const dados = new URLSearchParams({ token: token, nome: user.nome, email: user.email, papel: user.papel });
    res.redirect('/login.html?google=ok#' + dados.toString());
  } catch (e) {
    console.error('Erro no login com o Google:', e);
    falhaGoogle(res, 'Falha ao conectar com o Google');
  }
});

app.post('/api/orders', (req, res) => {
  const { clienteId, clienteNome, clienteEmail, itens, total, endereco, pagamento } = req.body;
  if (!clienteNome || !clienteEmail || !itens || !itens.length || !total || !endereco || !pagamento) {
    return res.status(400).json({ erro: 'Dados do pedido incompletos' });
  }
  const pedido = {
    id: 'PED-' + Date.now().toString().slice(-6) + '-' + Math.floor(Math.random() * 1000),
    clienteId: clienteId || null, clienteNome, clienteEmail, itens, total, endereco, pagamento,
    status: 'Confirmado', criadoEm: new Date().toISOString()
  };
  orders.push(pedido);
  writeJSON('orders.json', orders);
  io.emit('novo-pedido', pedido);
  res.status(201).json({ mensagem: 'Pedido criado com sucesso', pedido });
});

// ---------------------------------------------------------------------------
// Rotas Administrativas (JWT + admin)
// ---------------------------------------------------------------------------
app.get('/api/admin/settings', authenticateToken, requireAdmin, (req, res) => res.json(config));
app.put('/api/admin/settings/:key', authenticateToken, requireAdmin, (req, res) => {
  const { chave } = req.params;
  const { valor } = req.body;
  if (valor === undefined) return res.status(400).json({ erro: 'Valor é obrigatório' });
  const item = config.find(c => c.chave === chave);
  if (item) item.valor = valor;
  else config.push({ chave, valor, rotulo: chave });
  writeJSON('config.json', config);
  io.emit('config-atualizada', { chave, valor });
  res.json({ mensagem: 'Configuração atualizada', chave, valor });
});

app.get('/api/admin/social', authenticateToken, requireAdmin, (req, res) => res.json(social));
app.post('/api/admin/social', authenticateToken, requireAdmin, (req, res) => {
  const { icone, nome, url, ativo } = req.body;
  if (!icone || !nome || !url) return res.status(400).json({ erro: 'Preencha ícone, nome e URL' });
  const item = { id: uuidv4(), icone, nome, url, ativo: ativo !== false };
  social.push(item);
  writeJSON('social.json', social);
  io.emit('social-atualizada', social.filter(s => s.ativo));
  res.status(201).json(item);
});
app.put('/api/admin/social/:id', authenticateToken, requireAdmin, (req, res) => {
  const item = social.find(s => s.id === req.params.id);
  if (!item) return res.status(404).json({ erro: 'Rede social não encontrada' });
  const { icone, nome, url, ativo } = req.body;
  if (icone !== undefined) item.icone = icone;
  if (nome !== undefined) item.nome = nome;
  if (url !== undefined) item.url = url;
  if (ativo !== undefined) item.ativo = ativo;
  writeJSON('social.json', social);
  io.emit('social-atualizada', social.filter(s => s.ativo));
  res.json(item);
});
app.delete('/api/admin/social/:id', authenticateToken, requireAdmin, (req, res) => {
  const idx = social.findIndex(s => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ erro: 'Rede social não encontrada' });
  social.splice(idx, 1);
  writeJSON('social.json', social);
  io.emit('social-atualizada', social.filter(s => s.ativo));
  res.json({ mensagem: 'Rede social excluída' });
});

app.get('/api/admin/categories', authenticateToken, requireAdmin, (req, res) => res.json(categories));
app.post('/api/admin/categories', authenticateToken, requireAdmin, (req, res) => {
  const { nome, slug, ativo } = req.body;
  if (!nome || !slug) return res.status(400).json({ erro: 'Nome e slug são obrigatórios' });
  const item = { id: 'c' + Date.now(), nome, slug, ativo: ativo !== false };
  categories.push(item);
  writeJSON('categories.json', categories);
  io.emit('categorias-atualizadas', categories.filter(c => c.ativo));
  res.status(201).json(item);
});
app.put('/api/admin/categories/:id', authenticateToken, requireAdmin, (req, res) => {
  const item = categories.find(c => c.id === req.params.id);
  if (!item) return res.status(404).json({ erro: 'Categoria não encontrada' });
  const { nome, slug, ativo } = req.body;
  if (nome !== undefined) item.nome = nome;
  if (slug !== undefined) item.slug = slug;
  if (ativo !== undefined) item.ativo = ativo;
  writeJSON('categories.json', categories);
  io.emit('categorias-atualizadas', categories.filter(c => c.ativo));
  res.json(item);
});
app.delete('/api/admin/categories/:id', authenticateToken, requireAdmin, (req, res) => {
  const idx = categories.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ erro: 'Categoria não encontrada' });
  categories.splice(idx, 1);
  writeJSON('categories.json', categories);
  io.emit('categorias-atualizadas', categories.filter(c => c.ativo));
  res.json({ mensagem: 'Categoria excluída' });
});

app.get('/api/admin/products', authenticateToken, requireAdmin, (req, res) => res.json(products));
app.post('/api/admin/products', authenticateToken, requireAdmin, (req, res) => {
  const { nome, categoria, preco, precoAntigo, estoque, descricao, cores, tamanhos, imagens, tag, ativo } = req.body;
  if (!nome || !categoria || preco == null || estoque == null || !descricao) {
    return res.status(400).json({ erro: 'Preencha todos os campos obrigatórios' });
  }
  const item = {
    id: 'p' + Date.now(), nome, categoria, preco: Number(preco),
    precoAntigo: precoAntigo ? Number(precoAntigo) : null, estoque: Number(estoque), descricao,
    cores: cores || [], tamanhos: tamanhos || [], imagens: imagens || [], tag: tag || null,
    ativo: ativo !== false, criadoEm: new Date().toISOString()
  };
  products.push(item);
  writeJSON('products.json', products);
  io.emit('novo-produto', item);
  res.status(201).json(item);
});
app.put('/api/admin/products/:id', authenticateToken, requireAdmin, (req, res) => {
  const item = products.find(p => p.id === req.params.id);
  if (!item) return res.status(404).json({ erro: 'Produto não encontrado' });
  const { nome, categoria, preco, precoAntigo, estoque, descricao, cores, tamanhos, imagens, tag, ativo } = req.body;
  if (nome !== undefined) item.nome = nome;
  if (categoria !== undefined) item.categoria = categoria;
  if (preco !== undefined) item.preco = Number(preco);
  if (precoAntigo !== undefined) item.precoAntigo = precoAntigo ? Number(precoAntigo) : null;
  if (estoque !== undefined) item.estoque = Number(estoque);
  if (descricao !== undefined) item.descricao = descricao;
  if (cores !== undefined) item.cores = cores;
  if (tamanhos !== undefined) item.tamanhos = tamanhos;
  if (imagens !== undefined) item.imagens = imagens;
  if (tag !== undefined) item.tag = tag;
  if (ativo !== undefined) item.ativo = ativo;
  writeJSON('products.json', products);
  io.emit('produto-atualizado', item);
  res.json(item);
});
app.delete('/api/admin/products/:id', authenticateToken, requireAdmin, (req, res) => {
  const idx = products.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ erro: 'Produto não encontrado' });
  const removido = products[idx];
  products.splice(idx, 1);
  writeJSON('products.json', products);
  io.emit('produto-excluido', { id: removido.id });
  res.json({ mensagem: 'Produto excluído' });
});

app.get('/api/admin/orders', authenticateToken, requireAdmin, (req, res) => {
  const lista = [...orders].sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm));
  res.json(lista);
});
app.get('/api/admin/orders/cliente/:clienteId', authenticateToken, requireAdmin, (req, res) => {
  const lista = orders.filter(o => o.clienteId === req.params.clienteId || o.clienteEmail === req.query.email);
  res.json(lista.sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm)));
});

// Pedidos do cliente logado (público, exige token)
app.get('/api/orders/me', authenticateToken, (req, res) => {
  const lista = orders.filter(o => o.clienteId === req.user.id || o.clienteEmail === req.user.email);
  res.json(lista.sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm)));
});
app.patch('/api/admin/orders/:id', authenticateToken, requireAdmin, (req, res) => {
  const { status } = req.body;
  if (!status) return res.status(400).json({ erro: 'Status é obrigatório' });
  const pedido = orders.find(o => o.id === req.params.id);
  if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado' });
  pedido.status = status;
  writeJSON('orders.json', orders);
  io.emit('pedido-atualizado', pedido);
  res.json(pedido);
});

app.get('/api/admin/leads', authenticateToken, requireAdmin, (req, res) => {
  res.json([...leads].sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm)));
});
app.patch('/api/admin/leads/:id', authenticateToken, requireAdmin, (req, res) => {
  const { status } = req.body;
  const lead = leads.find(l => l.id === req.params.id);
  if (!lead) return res.status(404).json({ erro: 'Lead não encontrado' });
  lead.status = status || lead.status;
  writeJSON('leads.json', leads);
  io.emit('lead-atualizado', lead);
  res.json(lead);
});
app.delete('/api/admin/leads/:id', authenticateToken, requireAdmin, (req, res) => {
  const idx = leads.findIndex(l => l.id === req.params.id);
  if (idx === -1) return res.status(404).json({ erro: 'Lead não encontrado' });
  leads.splice(idx, 1);
  writeJSON('leads.json', leads);
  io.emit('lead-excluido', { id: req.params.id });
  res.json({ mensagem: 'Lead excluído' });
});

app.get('/api/admin/feedbacks', authenticateToken, requireAdmin, (req, res) => {
  res.json([...feedbacks].sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm)));
});
app.patch('/api/admin/feedbacks/:id', authenticateToken, requireAdmin, (req, res) => {
  const item = feedbacks.find(f => f.id === req.params.id);
  if (!item) return res.status(404).json({ erro: 'Feedback não encontrado' });
  if (req.body.aprovado !== undefined) item.aprovado = !!req.body.aprovado;
  writeJSON('feedbacks.json', feedbacks);
  io.emit('feedbacks-atualizados', feedbacksAprovados());
  res.json(item);
});
app.delete('/api/admin/feedbacks/:id', authenticateToken, requireAdmin, (req, res) => {
  const idx = feedbacks.findIndex(f => f.id === req.params.id);
  if (idx === -1) return res.status(404).json({ erro: 'Feedback não encontrado' });
  feedbacks.splice(idx, 1);
  writeJSON('feedbacks.json', feedbacks);
  io.emit('feedbacks-atualizados', feedbacksAprovados());
  res.json({ mensagem: 'Feedback excluído' });
});

app.get('/api/admin/users', authenticateToken, requireAdmin, (req, res) => {
  res.json(users.map(u => ({ id: u.id, nome: u.nome, email: u.email, papel: u.papel, criadoEm: u.criadoEm })));
});

app.get('/api/admin/stats', authenticateToken, requireAdmin, (req, res) => {
  const totalVendas = orders.reduce((acc, o) => acc + o.total, 0);
  const pedidosHoje = orders.filter(o => o.criadoEm.startsWith(new Date().toISOString().slice(0, 10))).length;
  res.json({
    totalVendas, faturamento: totalVendas, pedidosDoDia: pedidosHoje,
    totalPedidos: orders.length, produtosCadastrados: products.length,
    clientesCadastrados: users.filter(u => u.papel === 'cliente').length,
    pedidos: orders.length, leads: leads.length
  });
});

// ---------------------------------------------------------------------------
// Arquivos estáticos
// ---------------------------------------------------------------------------
const publicoDir = path.join(__dirname, '../frontend/publico');
const adminDir = path.join(__dirname, '../frontend/admin');
app.use(express.static(publicoDir, {
  setHeaders: (res, path) => {
    if (path.endsWith('.html')) {
      res.set('Content-Type', 'text/html; charset=utf-8');
    } else if (path.endsWith('.css')) {
      res.set('Content-Type', 'text/css; charset=utf-8');
    } else if (path.endsWith('.js')) {
      res.set('Content-Type', 'application/javascript; charset=utf-8');
    }
  }
}));
app.use('/admin', express.static(adminDir, {
  setHeaders: (res, path) => {
    if (path.endsWith('.html')) {
      res.set('Content-Type', 'text/html; charset=utf-8');
    } else if (path.endsWith('.css')) {
      res.set('Content-Type', 'text/css; charset=utf-8');
    } else if (path.endsWith('.js')) {
      res.set('Content-Type', 'application/javascript; charset=utf-8');
    }
  }
}));

app.get('/', (req, res) => res.sendFile(path.join(publicoDir, 'index.html')));
// /admin.html redireciona para /admin/login.html para que os caminhos
// relativos (css/, js/) resolvam dentro da pasta do painel.
app.get('/admin.html', (req, res) => res.redirect('/admin/login.html'));
app.get('/admin', (req, res) => res.redirect('/admin/login.html'));

// ---------------------------------------------------------------------------
// Socket.io (tempo real)
// ---------------------------------------------------------------------------
const http = require('http');
const server = http.createServer(app);
const { Server } = require('socket.io');
const io = new Server(server, { cors: { origin: '*' } });

io.on('connection', (socket) => {
  console.log('🔌 Cliente conectado via Socket.io:', socket.id);
  socket.on('disconnect', () => console.log('🔌 Cliente desconectado:', socket.id));
});

// ---------------------------------------------------------------------------
// Inicialização
// ---------------------------------------------------------------------------
seed();

server.listen(PORT, () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
  console.log(`📦 Painel admin: http://localhost:${PORT}/admin.html`);
  console.log(`👤 Admin padrão: ${process.env.ADMIN_EMAIL || 'admin@neoestilo.com'} / ${process.env.ADMIN_PASSWORD || 'admin123'}`);
});

module.exports = app;
