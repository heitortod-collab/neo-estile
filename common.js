/* ==========================================================================
   Neo Estilo - Painel Admin (Comum)
   API com JWT, navegação, toast, controle de sessão e Socket.io (tempo real)
   ========================================================================== */

const API = 'http://localhost:3001/api';

const state = {
  token: localStorage.getItem('adminToken') || '',
  user: JSON.parse(localStorage.getItem('adminUser') || 'null'),
  socket: null,
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel || ''));

function toast(msg, tipo = 'sucesso') {
  try {
    let container = $('#toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const el = document.createElement('div');
    el.className = 'toast toast-' + tipo;
    el.innerHTML = '<span>' + msg + '</span><button style="background:none;border:none;color:#fff;font-size:1.3rem;cursor:pointer;padding:0 0.5rem;">✕</button>';
    el.querySelector('button').onclick = function() { el.remove(); };
    container.appendChild(el);
    setTimeout(function() { el.remove(); }, 4000);
  } catch (e) {
    console.error('toast error:', e);
    alert(msg);
  }
}

async function apiFetch(path, opts) {
  opts = opts || {};
  var method = opts.method || 'GET';
  var body = opts.body;
  var headers = { 'Content-Type': 'application/json' };
  if (state.token) headers.Authorization = 'Bearer ' + state.token;
  var fetchOpts = { method: method, headers: headers };
  if (body) fetchOpts.body = JSON.stringify(body);
  var res = await fetch(API + path, fetchOpts);
  var data;
  try { data = await res.json(); } catch (e) { data = {}; }
  if (!res.ok) {
    // No próprio login, mostra o erro real (senha errada) em vez de recarregar a página.
    var ehLogin = path.indexOf('/auth/login') === 0;
    if ((res.status === 401 || res.status === 403) && state.token && !ehLogin) {
      logout();
      throw new Error('Sessão expirada. Faça login novamente.');
    }
    throw new Error(data.erro || 'Erro ' + res.status);
  }
  return data;
}

function logout() {
  state.token = '';
  state.user = null;
  localStorage.removeItem('adminToken');
  localStorage.removeItem('adminUser');
  if (state.socket) {
    try { state.socket.disconnect(); } catch (e) {}
    state.socket = null;
  }
  window.location.href = 'login.html';
}

function formatarPreco(v) {
  return 'R$ ' + Number(v || 0).toFixed(2).replace('.', ',');
}

function formatarData(iso) {
  if (!iso) return '—';
  var d = new Date(iso);
  return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function verificarSessao() {
  if (!state.token) { logout(); return false; }
  return true;
}

function initSocket() {
  if (!state.token) return;
  var io = window.io;
  if (!io) return;
  try {
    state.socket = io(API.replace('/api', ''), { transports: ['websocket', 'polling'] });

    state.socket.on('connect', function() { console.log('🔌 Socket conectado'); });

    state.socket.on('novo-pedido', function(pedido) {
      toast('Novo pedido #' + pedido.id + ' de ' + pedido.clienteNome, 'sucesso');
      if (window.recarregarDados) window.recarregarDados();
    });

    state.socket.on('pedido-atualizado', function(pedido) {
      toast('Pedido #' + pedido.id + ' atualizado: ' + pedido.status, 'sucesso');
      if (window.recarregarDados) window.recarregarDados();
    });

    state.socket.on('feedback-novo', function(feedback) {
      toast('Novo feedback de ' + feedback.nome + ' (aguardando aprovação)', 'sucesso');
      atualizarContadorFeedbacks();
      if (window.recarregarDados) window.recarregarDados();
    });

    state.socket.on('feedbacks-atualizados', function() {
      atualizarContadorFeedbacks();
      if (window.recarregarDados) window.recarregarDados();
    });

    state.socket.on('novo-lead', function(lead) {
      toast('Novo lead: ' + lead.nome, 'sucesso');
      if (window.recarregarDados) window.recarregarDados();
    });

    state.socket.on('lead-atualizado', function() { if (window.recarregarDados) window.recarregarDados(); });
    state.socket.on('lead-excluido', function() { if (window.recarregarDados) window.recarregarDados(); });

    state.socket.on('novo-produto', function(produto) {
      toast('Novo produto: ' + produto.nome, 'sucesso');
      if (window.recarregarDados) window.recarregarDados();
    });

    state.socket.on('produto-atualizado', function() { if (window.recarregarDados) window.recarregarDados(); });
    state.socket.on('produto-excluido', function() { if (window.recarregarDados) window.recarregarDados(); });

    state.socket.on('categorias-atualizadas', function() {
      if (window.recarregarDados) window.recarregarDados();
    });

    state.socket.on('social-atualizada', function() {
      if (window.onSocialAtualizada) window.onSocialAtualizada();
    });

    state.socket.on('config-atualizada', function(dados) {
      toast('Configuração atualizada: ' + dados.chave, 'sucesso');
    });
  } catch (e) {
    console.warn('Socket.io não disponível:', e);
  }
}

// Contador de feedbacks aguardando aprovação no menu
async function atualizarContadorFeedbacks() {
  if (!state.token) return;
  var link = document.querySelector('.sidebar-nav a[href="feedbacks.html"]');
  if (!link) return;
  try {
    var lista = await apiFetch('/admin/feedbacks');
    var pendentes = lista.filter(function(f) { return !f.aprovado; }).length;
    var selo = link.querySelector('.contador-pendentes');
    if (!selo) {
      selo = document.createElement('span');
      selo.className = 'contador-pendentes';
      link.appendChild(selo);
    }
    selo.textContent = pendentes;
    selo.style.display = pendentes ? 'inline-grid' : 'none';
  } catch (e) { /* silencioso */ }
}

function initSidebar() {
  var btn = $('#btn-menu');
  var sidebar = $('.sidebar');
  if (btn && sidebar) {
    btn.onclick = function() { sidebar.classList.toggle('aberto'); };
    document.addEventListener('click', function(e) {
      if (!sidebar.classList.contains('aberto')) return;
      if (!sidebar.contains(e.target) && !btn.contains(e.target)) sidebar.classList.remove('aberto');
    });
  }
}

function marcarLinkAtivo() {
  var path = location.pathname;
  $$('.sidebar-nav a').forEach(function(a) {
    var href = a.getAttribute('href');
    if (href && path.endsWith(href)) a.classList.add('ativo');
    else a.classList.remove('ativo');
  });
}

window.state = state;
window.apiFetch = apiFetch;
window.toast = toast;
window.logout = logout;
window.formatarPreco = formatarPreco;
window.formatarData = formatarData;
window.verificarSessao = verificarSessao;
window.initSocket = initSocket;

document.addEventListener('DOMContentLoaded', function() {
  initSidebar();
  marcarLinkAtivo();
  initSocket();
  atualizarContadorFeedbacks();
  var btnSair = $('#btn-sair');
  if (btnSair) btnSair.onclick = function(e) { e.preventDefault(); logout(); };
  var userNome = $('#user-nome');
  var userEmail = $('#user-email');
  if (state.user) {
    if (userNome) userNome.textContent = state.user.nome;
    if (userEmail) userEmail.textContent = state.user.email;
  }
});
