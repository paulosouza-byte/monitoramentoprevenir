// ============================================================
// Prevenir - Monitoramento | Lógica Web (Adaptada para Navegador)
// ============================================================

// ---------- CONFIGURAÇÃO ----------
const CONFIG = {
  URL_WEB_APP: 'https://script.google.com/macros/s/AKfycbyxftYNfP95N0VvboQbrAjR7Ea7DdRAVc_a2BKVeSESz8Sy9yBDD9ZrGmBdrfob_5Ot/exec',
  TIMEOUT_LOGIN_MS: 50000,
  TIMEOUT_MODULO_MS: 30000
};

const MODULOS_NOVA_ABA = ['ordem_pagamento'];

// ---------- REFERÊNCIAS DOM ----------
const telaLogin = document.getElementById('telaLogin');
const barraLogado = document.getElementById('barraLogado');
const telaMenu = document.getElementById('telaMenu');
const telaSubAgendamentos = document.getElementById('telaSubAgendamentos');
const telaSubEquipamentos = document.getElementById('telaSubEquipamentos');
const telaSubBloqueioRetiradas = document.getElementById('telaSubBloqueioRetiradas');
const frameContainer = document.getElementById('frameContainer');
const frameNovaOS = document.getElementById('frameNovaOS');
const erroEl = document.getElementById('erro');

// ---------- ESTADO ----------
let usuarioAtual = '';
let permissoesAtuais = ['TODOS'];

// ============================================================
// MOSTRAR / ESCONDER SENHA (olhinho)
// ============================================================
function _senhaAplicarEstado(mostrar) {
  const campoSenha = document.getElementById('senha');
  const btn = document.getElementById('btnMostrarSenha');
  const olhoFechado = document.getElementById('iconeOlhoFechado');
  const olhoAberto  = document.getElementById('iconeOlhoAberto');
  if (!campoSenha || !btn) return;

  if (mostrar) {
    campoSenha.type = 'text';
    btn.setAttribute('aria-label', 'Esconder senha');
    btn.setAttribute('title', 'Esconder senha');
    if (olhoFechado) olhoFechado.style.display = 'none';
    if (olhoAberto)  olhoAberto.style.display = '';
  } else {
    campoSenha.type = 'password';
    btn.setAttribute('aria-label', 'Mostrar senha');
    btn.setAttribute('title', 'Mostrar senha');
    if (olhoFechado) olhoFechado.style.display = '';
    if (olhoAberto)  olhoAberto.style.display = 'none';
  }
}

(function _initMostrarSenha() {
  const btn = document.getElementById('btnMostrarSenha');
  const campoSenha = document.getElementById('senha');
  if (!btn || !campoSenha) return;

  btn.addEventListener('click', function () {
    const estaMostrando = campoSenha.type === 'text';
    _senhaAplicarEstado(!estaMostrando);
    campoSenha.focus();
  });
})();

// ---------- ZOOM ----------
const ZOOM = {
  MIN: 80,
  MAX: 160,
  STEP: 5,
  DEFAULT: 100,
  STORAGE_KEY: 'zoomSidepanel',
  atual: 100
};

function _zoomAplicar(valor) {
  const v = Math.max(ZOOM.MIN, Math.min(ZOOM.MAX, valor));
  ZOOM.atual = v;
  document.body.style.zoom = (v / 100);
  document.documentElement.style.setProperty('--zoom', v / 100);
  if (!document.body.style.zoom) {
    document.documentElement.style.fontSize = (16 * v / 100) + 'px';
  }
  const lbl = document.getElementById('zoomLabel');
  const sld = document.getElementById('zoomSlider');
  if (lbl) lbl.textContent = v + '%';
  if (sld && Number(sld.value) !== v) sld.value = v;
}

// Mudança: Usando localStorage em vez de chrome.storage
function _zoomSalvar(valor) {
  try {
    localStorage.setItem(ZOOM.STORAGE_KEY, valor);
  } catch (e) { /* noop */ }
}

function _zoomSet(valor, persistir) {
  _zoomAplicar(valor);
  if (persistir) _zoomSalvar(ZOOM.atual);
}

function _zoomInit() {
  const slider = document.getElementById('zoomSlider');
  const btnMenos = document.getElementById('zoomMenos');
  const btnMais = document.getElementById('zoomMais');
  if (!slider) return;

  try {
    const v = Number(localStorage.getItem(ZOOM.STORAGE_KEY));
    _zoomAplicar(isNaN(v) || v === 0 ? ZOOM.DEFAULT : v);
  } catch (e) {
    _zoomAplicar(ZOOM.DEFAULT);
  }

  slider.addEventListener('input', function () {
    _zoomSet(Number(this.value), true);
  });

  if (btnMenos) {
    btnMenos.addEventListener('click', function () {
      _zoomSet(ZOOM.atual - ZOOM.STEP, true);
    });
  }
  if (btnMais) {
    btnMais.addEventListener('click', function () {
      _zoomSet(ZOOM.atual + ZOOM.STEP, true);
    });
  }

  document.addEventListener('keydown', function (ev) {
    if (!(ev.ctrlKey || ev.metaKey)) return;
    if (ev.key === '+' || ev.key === '=') {
      ev.preventDefault();
      _zoomSet(ZOOM.atual + ZOOM.STEP, true);
    } else if (ev.key === '-') {
      ev.preventDefault();
      _zoomSet(ZOOM.atual - ZOOM.STEP, true);
    } else if (ev.key === '0') {
      ev.preventDefault();
      _zoomSet(ZOOM.DEFAULT, true);
    }
  });
}

function _zoomMostrar(mostrar) {
  const w = document.getElementById('zoomWidget');
  if (!w) return;
  w.classList.toggle('on', !!mostrar);
}

// ---------- GRUPOS DE MÓDULOS ----------
const GRUPOS_DE_MODULOS = {
  'agendamentos': ['novas_instalacoes', 'novaos', 'concluir', 'reagendar', 'cancelar', 'envio_links'],
  'bloqueio_retiradas': ['bloqueio_sinal', 'retiradas', 'relatorio_sisgetrak'],
  'equipamentos': ['estoque_envio', 'estoque_pendentes', 'estoque_saldo', 'estoque_entrada_manual', 'cadastrar_equipamento'],
  'relatorios': ['relatorio_agendamentos']
};

// ============================================================
// PERMISSÕES
// ============================================================

function temPermissao(modulo) {
  if (!modulo) return true;
  if (permissoesAtuais.indexOf('TODOS') !== -1) return true;

  const filhos = GRUPOS_DE_MODULOS[modulo];
  if (filhos) {
    return filhos.some(function (f) { return permissoesAtuais.indexOf(f) !== -1; });
  }
  return permissoesAtuais.indexOf(modulo) !== -1;
}

function aplicarPermissoes() {
  document.querySelectorAll('.menu-card').forEach(function (card) {
    if (card.hasAttribute('data-voltar')) return;
    const modulo = card.getAttribute('data-modulo');
    card.style.display = temPermissao(modulo) ? '' : 'none';
  });

  const GRUPOS = {
    'telaSubAgendamentos': GRUPOS_DE_MODULOS['agendamentos'],
    'telaSubBloqueioRetiradas': GRUPOS_DE_MODULOS['bloqueio_retiradas'],
    'telaSubEquipamentos': GRUPOS_DE_MODULOS['equipamentos']
  };

  Object.keys(GRUPOS).forEach(function (telaId) {
    const tela = document.getElementById(telaId);
    if (!tela) return;
    const filhos = GRUPOS[telaId];
    const temAlgum = filhos.some(function (f) { return temPermissao(f); });
    tela.setAttribute('data-vazia', temAlgum ? 'false' : 'true');
  });
}

// ============================================================
// NAVEGAÇÃO
// ============================================================

// ============================================================
// TELA DE CARREGAMENTO (círculo de progresso até 100%)
// ============================================================
const LOADER = {
  el: document.getElementById('loader'),
  arco: document.getElementById('loaderArco'),
  pct: document.getElementById('loaderPct'),
  txt: document.getElementById('loaderTxt'),
  CIRC: 552.92,
  TETO: 92,
  p: 0,
  raf: 0,
  timer: 0,
  timerLimite: 0
};

function _loaderRender(p) {
  LOADER.p = p;
  LOADER.arco.style.strokeDashoffset = String(LOADER.CIRC * (1 - p / 100));
  LOADER.pct.style.setProperty('--p', String(Math.round(p)));
}

function _loaderCancelar() {
  cancelAnimationFrame(LOADER.raf);
  clearTimeout(LOADER.timer);
  clearTimeout(LOADER.timerLimite);
}

function loaderMostrar(texto) {
  _loaderCancelar();
  LOADER.el.classList.remove('saindo');
  LOADER.el.classList.add('on');
  LOADER.txt.textContent = texto || 'Carregando módulo...';
  _loaderRender(0);

  const t0 = performance.now();
  (function passo(agora) {
    const p = LOADER.TETO * (1 - Math.exp(-(agora - t0) / 1800));
    _loaderRender(p);
    LOADER.raf = requestAnimationFrame(passo);
  })(t0);

  LOADER.timerLimite = setTimeout(loaderConcluir, CONFIG.TIMEOUT_MODULO_MS);
}

function loaderConcluir() {
  if (!LOADER.el.classList.contains('on')) return;
  _loaderCancelar();
  const de = LOADER.p;
  const t0 = performance.now();
  const DUR = 350;
  (function passo(agora) {
    const k = Math.min(1, (agora - t0) / DUR);
    _loaderRender(de + (100 - de) * k);
    if (k < 1) {
      LOADER.raf = requestAnimationFrame(passo);
    } else {
      LOADER.timer = setTimeout(function () {
        LOADER.el.classList.add('saindo');
        LOADER.timer = setTimeout(loaderParar, 400);
      }, 250);
    }
  })(t0);
}

function loaderParar() {
  _loaderCancelar();
  LOADER.el.classList.remove('on', 'saindo');
  _loaderRender(0);
}

// ---------- LAYOUT DO MENU (lista / grade / split) ----------
const LAYOUT = {
  STORAGE_KEY: 'layoutMenu',
  VALIDOS: ['lista', 'grade', 'split'],
  DEFAULT: 'grade',
  MIN_LARGURA_SPLIT: 760,
  preferido: 'grade'
};

let telaAtual = 'menu';
let moduloAtual = '';

function _layoutEfetivo() {
  if (LAYOUT.preferido === 'split' && window.innerWidth < LAYOUT.MIN_LARGURA_SPLIT) return 'grade';
  return LAYOUT.preferido;
}

function _isSplit() {
  return _layoutEfetivo() === 'split';
}

function _marcarAtivo() {
  document.querySelectorAll('.menu-card').forEach(function (card) {
    const m = card.getAttribute('data-modulo');
    card.classList.toggle('ativo', !!m && m === moduloAtual);
  });
}

function _telaPorNome(nome) {
  return {
    menu: telaMenu,
    agendamentos: telaSubAgendamentos,
    equipamentos: telaSubEquipamentos,
    bloqueio_retiradas: telaSubBloqueioRetiradas
  }[nome] || telaMenu;
}

function _esconderTelasMenu() {
  telaMenu.style.display = 'none';
  telaSubAgendamentos.style.display = 'none';
  telaSubEquipamentos.style.display = 'none';
  telaSubBloqueioRetiradas.style.display = 'none';
}

function _limparIframe() {
  moduloAtual = '';
  frameContainer.classList.add('sem-modulo');
  frameContainer.classList.remove('carregando');
  loaderParar();
  try { frameNovaOS.src = 'about:blank'; } catch (e) { /* noop */ }
  _marcarAtivo();
}

function _aplicarClasseLayout() {
  document.body.classList.remove('layout-lista', 'layout-grade', 'layout-split');
  document.body.classList.add('layout-' + _layoutEfetivo());
  document.querySelectorAll('.layout-btn').forEach(function (b) {
    const ativo = b.getAttribute('data-layout') === LAYOUT.preferido;
    b.classList.toggle('ativo', ativo);
    b.setAttribute('aria-pressed', ativo ? 'true' : 'false');
  });
}

function _layoutLogado() {
  return barraLogado.style.display === 'flex';
}

function _renderizarTela() {
  _esconderTelasMenu();
  _telaPorNome(telaAtual).style.display = 'block';
  if (_isSplit()) {
    frameContainer.style.display = 'flex';
  } else if (moduloAtual) {
    _telaPorNome(telaAtual).style.display = 'none';
    frameContainer.style.display = 'flex';
  } else {
    frameContainer.style.display = 'none';
  }
  _marcarAtivo();
}

function definirLayout(modo, persistir) {
  if (LAYOUT.VALIDOS.indexOf(modo) === -1) modo = LAYOUT.DEFAULT;
  LAYOUT.preferido = modo;
  if (persistir) {
    try { localStorage.setItem(LAYOUT.STORAGE_KEY, modo); } catch (e) { /* noop */ }
  }
  _aplicarClasseLayout();
  if (_layoutLogado()) _renderizarTela();
}

function _layoutInit() {
  try {
    const salvo = localStorage.getItem(LAYOUT.STORAGE_KEY);
    LAYOUT.preferido = LAYOUT.VALIDOS.indexOf(salvo) !== -1 ? salvo : LAYOUT.DEFAULT;
  } catch (e) {
    LAYOUT.preferido = LAYOUT.DEFAULT;
  }
  _aplicarClasseLayout();

  document.querySelectorAll('.layout-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      definirLayout(b.getAttribute('data-layout'), true);
    });
  });

  window.addEventListener('resize', function () {
    _aplicarClasseLayout();
    if (_layoutLogado()) _renderizarTela();
  });
}

function mostrarLogado(nome, permissoes) {
  usuarioAtual = nome;
  permissoesAtuais = (permissoes && permissoes.length) ? permissoes : ['TODOS'];
  telaLogin.style.display = 'none';
  barraLogado.style.display = 'flex';
  document.body.classList.add('logado');
  document.getElementById('nomeLogado').textContent = nome;
  _zoomMostrar(true);
  aplicarPermissoes();
  mostrarMenu();
}

function _esconderTodasAsTelas() {
  _esconderTelasMenu();
  frameContainer.style.display = 'none';
  _limparIframe();
}

function _mostrarTela(nome) {
  telaAtual = nome;
  if (!_isSplit()) _limparIframe();
  _renderizarTela();
}

function mostrarMenu() { _mostrarTela('menu'); }
function mostrarSubAgendamentos() { _mostrarTela('agendamentos'); }
function mostrarSubEquipamentos() { _mostrarTela('equipamentos'); }
function mostrarSubBloqueioRetiradas() { _mostrarTela('bloqueio_retiradas'); }

function mostrarLogin() {
  telaLogin.style.display = 'block';
  barraLogado.style.display = 'none';
  document.body.classList.remove('logado');
  _esconderTodasAsTelas();
  _zoomMostrar(false);

  _senhaAplicarEstado(false);

  const campoUsuario = document.getElementById('usuario');
  if (campoUsuario) {
    setTimeout(function () { campoUsuario.focus(); }, 100);
  }
}

// ============================================================
// ABERTURA DE MÓDULOS
// ============================================================

function _urlModulo(modulo, extras) {
  let url = CONFIG.URL_WEB_APP +
    '?modulo=' + encodeURIComponent(modulo) +
    '&usuario=' + encodeURIComponent(usuarioAtual);
  if (extras && extras.placa) url += '&placa=' + encodeURIComponent(extras.placa);
  return url;
}

function abrirModulo(modulo, extras) {
  moduloAtual = modulo;
  frameContainer.classList.remove('sem-modulo');
  frameContainer.classList.add('carregando');
  loaderMostrar('Carregando módulo...');
  frameNovaOS.src = _urlModulo(modulo, extras);
  _renderizarTela();
}

function abrirModuloEmNovaAba(modulo) {
  window.open(_urlModulo(modulo), '_blank', 'noopener');
}

function abrirModuloOuNovaAba(modulo) {
  if (MODULOS_NOVA_ABA.indexOf(modulo) !== -1) {
    abrirModuloEmNovaAba(modulo);
  } else {
    abrirModulo(modulo);
  }
}

// ============================================================
// EVENT LISTENERS — MENUS
// ============================================================

document.querySelectorAll('#telaMenu .menu-card').forEach(function (card) {
  card.addEventListener('click', function () {
    if (card.classList.contains('disabled')) return;
    const modulo = card.getAttribute('data-modulo');
    
    if (modulo === 'agendamentos') { mostrarSubAgendamentos(); return; }
    if (modulo === 'equipamentos') { mostrarSubEquipamentos(); return; }
    if (modulo === 'bloqueio_retiradas') { mostrarSubBloqueioRetiradas(); return; }
    
    abrirModuloOuNovaAba(modulo);
  });
});

document.querySelectorAll('#telaSubAgendamentos .menu-card').forEach(function (card) {
  card.addEventListener('click', function () {
    if (card.classList.contains('disabled')) return;
    if (card.hasAttribute('data-voltar')) { mostrarMenu(); return; }
    abrirModuloOuNovaAba(card.getAttribute('data-modulo'));
  });
});

document.querySelectorAll('#telaSubEquipamentos .menu-card').forEach(function (card) {
  card.addEventListener('click', function () {
    if (card.classList.contains('disabled')) return;
    if (card.hasAttribute('data-voltar')) { mostrarMenu(); return; }
    abrirModuloOuNovaAba(card.getAttribute('data-modulo'));
  });
});

document.querySelectorAll('#telaSubBloqueioRetiradas .menu-card').forEach(function (card) {
  card.addEventListener('click', function () {
    if (card.classList.contains('disabled')) return;
    if (card.hasAttribute('data-voltar')) { mostrarMenu(); return; }
    abrirModuloOuNovaAba(card.getAttribute('data-modulo'));
  });
});

document.getElementById('btnMenu').addEventListener('click', mostrarMenu);

// ---------- ABRIR MÓDULO A PARTIR DE DENTRO DE OUTRO MÓDULO ----------
// Ex.: botão "Criar Nova OS" da tela Novas Instalações abre a Nova OS aqui mesmo.
const MODULOS_VIA_MENSAGEM = ['novaos'];

window.addEventListener('message', function (ev) {
  const origemOk = /^https:\/\/[a-z0-9-]+\.googleusercontent\.com$/i.test(ev.origin) ||
                   ev.origin === 'https://script.google.com';
  if (!origemOk) return;

  const d = ev.data;
  if (!d || d.tipo !== 'prevenir:abrirModulo') return;
  if (!_layoutLogado()) return;
  if (MODULOS_VIA_MENSAGEM.indexOf(d.modulo) === -1) return;
  if (!temPermissao(d.modulo)) return;

  const placa = String(d.placa || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  abrirModulo(d.modulo, { placa: placa });

  try { ev.source.postMessage({ tipo: 'prevenir:ack' }, ev.origin); } catch (e) { /* noop */ }
});

frameNovaOS.addEventListener('load', function () {
  frameContainer.classList.remove('carregando');
  if (moduloAtual) loaderConcluir();
});

// ============================================================
// FRASE DO DIA (uma por dia, pelo dia do ano)
// Para trocar o conteúdo, edite a lista abaixo: [texto, referência]
// ============================================================
const FRASES_DO_DIA = [
  ['O Senhor é o meu pastor; nada me faltará.', 'Salmos 23:1'],
  ['Posso todas as coisas em Cristo que me fortalece.', 'Filipenses 4:13'],
  ['Esforça-te, e tem bom ânimo; não pasmes, nem te espantes, porque o Senhor teu Deus é contigo, por onde quer que andares.', 'Josué 1:9'],
  ['Confia no Senhor de todo o teu coração e não te estribes no teu próprio entendimento.', 'Provérbios 3:5'],
  ['Não temas, porque eu sou contigo; não te assombres, porque eu sou o teu Deus; eu te fortaleço, e te ajudo.', 'Isaías 41:10'],
  ['O meu socorro vem do Senhor, que fez os céus e a terra.', 'Salmos 121:2'],
  ['Vinde a mim, todos os que estais cansados e oprimidos, e eu vos aliviarei.', 'Mateus 11:28'],
  ['Deus é o nosso refúgio e fortaleza, socorro bem presente na angústia.', 'Salmos 46:1'],
  ['Entrega o teu caminho ao Senhor, confia nele, e ele o fará.', 'Salmos 37:5'],
  ['Confia ao Senhor as tuas obras, e teus pensamentos serão estabelecidos.', 'Provérbios 16:3'],
  ['Tudo tem o seu tempo determinado, e há tempo para todo o propósito debaixo do céu.', 'Eclesiastes 3:1'],
  ['Deixo-vos a paz, a minha paz vos dou; não se turbe o vosso coração, nem se atemorize.', 'João 14:27'],
  ['Deus não nos deu o espírito de temor, mas de fortaleza, e de amor, e de moderação.', '2 Timóteo 1:7'],
  ['O Senhor é a minha luz e a minha salvação; a quem temerei?', 'Salmos 27:1'],
  ['Tudo quanto fizerdes, fazei-o de coração, como ao Senhor, e não aos homens.', 'Colossenses 3:23'],
  ['Não nos cansemos de fazer o bem, porque a seu tempo ceifaremos, se não desfalecermos.', 'Gálatas 6:9'],
  ['Este é o dia que fez o Senhor; regozijemo-nos e alegremo-nos nele.', 'Salmos 118:24'],
  ['As misericórdias do Senhor não têm fim; novas são cada manhã; grande é a tua fidelidade.', 'Lamentações 3:22-23'],
  ['A resposta branda desvia o furor, mas a palavra dura suscita a ira.', 'Provérbios 15:1'],
  ['Provai, e vede que o Senhor é bom; bem-aventurado o homem que nele confia.', 'Salmos 34:8'],
  ['Sobre tudo o que se deve guardar, guarda o teu coração, porque dele procedem as saídas da vida.', 'Provérbios 4:23'],
  ['Ensina-nos a contar os nossos dias, de tal maneira que alcancemos corações sábios.', 'Salmos 90:12'],
  ['Basta a cada dia o seu mal. Não vos inquieteis pelo dia de amanhã.', 'Mateus 6:34'],
  ['Todas as vossas coisas sejam feitas com amor.', '1 Coríntios 16:14'],
  ['Se algum de vós tem falta de sabedoria, peça-a a Deus, que a todos dá liberalmente.', 'Tiago 1:5'],
  ['Lança o teu cuidado sobre o Senhor, e ele te susterá.', 'Salmos 55:22'],
  ['Os que esperam no Senhor renovarão as forças; correrão, e não se cansarão; caminharão, e não se fatigarão.', 'Isaías 40:31'],
  ['Sabemos que todas as coisas contribuem juntamente para o bem daqueles que amam a Deus.', 'Romanos 8:28'],
  ['Eu bem sei os pensamentos que penso de vós, diz o Senhor; pensamentos de paz e não de mal.', 'Jeremias 29:11'],
  ['Elevo os meus olhos para os montes, de onde vem o meu socorro.', 'Salmos 121:1'],
  ['A fé é o firme fundamento das coisas que se esperam.', 'Hebreus 11:1']
];

function _diaDoAno(d) {
  const inicio = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d - inicio) / 86400000);
}

function _fraseDoDiaInit() {
  const hoje = new Date();
  const item = FRASES_DO_DIA[_diaDoAno(hoje) % FRASES_DO_DIA.length];
  document.querySelectorAll('.frase-dia').forEach(function (el) {
    el.textContent = '';
    const t = document.createElement('div');
    t.className = 'fd-titulo';
    t.textContent = 'FRASE DO DIA';
    const x = document.createElement('div');
    x.className = 'fd-texto';
    x.textContent = '\u201C' + item[0] + '\u201D';
    const r = document.createElement('div');
    r.className = 'fd-ref';
    r.textContent = item[1];
    el.appendChild(t); el.appendChild(x); el.appendChild(r);
    el.classList.add('on');
  });
}

// ============================================================
// ESTADO INICIAL (Adaptado para localStorage)
// ============================================================

_zoomInit();
_layoutInit();
_fraseDoDiaInit();

try {
  const userLogado = localStorage.getItem('usuarioLogado');
  const permLogado = localStorage.getItem('permissoesLogado');
  
  if (userLogado && permLogado) {
    mostrarLogado(userLogado, JSON.parse(permLogado));
  } else {
    localStorage.removeItem('usuarioLogado');
    localStorage.removeItem('permissoesLogado');
    mostrarLogin();
  }
} catch (e) {
  console.warn('[Prevenir] localStorage indisponível:', e);
  mostrarLogin();
}

// ============================================================
// LOGIN
// ============================================================

function _fetchComTimeout(url, options, timeoutMs) {
  return new Promise(function (resolve, reject) {
    const timer = setTimeout(function () {
      reject(new Error('Tempo esgotado ao conectar com o servidor (' + (timeoutMs / 1000) + 's).'));
    }, timeoutMs);

    fetch(url, options)
      .then(function (resp) { clearTimeout(timer); resolve(resp); })
      .catch(function (erro) { clearTimeout(timer); reject(erro); });
  });
}

function _executarLogin() {
  const campoUsuario = document.getElementById('usuario');
  const campoSenha = document.getElementById('senha');
  const btn = document.getElementById('btnLogin');

  const usuario = campoUsuario.value.trim();
  const senha = campoSenha.value;

  erroEl.style.display = 'none';
  erroEl.textContent = '';

  if (!usuario || !senha) {
    erroEl.textContent = 'Preencha usuário e senha.';
    erroEl.style.display = 'block';
    return;
  }

  if (btn.disabled) return;
  btn.disabled = true;
  btn.textContent = 'Entrando...';

  const url = CONFIG.URL_WEB_APP +
    '?action=login&usuario=' + encodeURIComponent(usuario) +
    '&senha=' + encodeURIComponent(senha);

  _fetchComTimeout(url, { method: 'GET' }, CONFIG.TIMEOUT_LOGIN_MS)
    .then(function (resp) {
      if (!resp.ok) {
        throw new Error('Servidor retornou HTTP ' + resp.status);
      }
      return resp.text();
    })
    .then(function (texto) {
      btn.disabled = false;
      btn.textContent = 'Entrar';

      try {
        const resultado = JSON.parse(texto);

        if (!resultado || typeof resultado !== 'object') {
          throw new Error('Resposta inválida.');
        }

        if (resultado.ok) {
          const permissoes = resultado.permissoes && resultado.permissoes.length
            ? resultado.permissoes : ['TODOS'];

          // Mudança: Usando localStorage
          localStorage.setItem('usuarioLogado', resultado.nome);
          localStorage.setItem('permissoesLogado', JSON.stringify(permissoes));
          
          mostrarLogado(resultado.nome, permissoes);
        } else {
          erroEl.textContent = resultado.erro || 'Usuário ou senha inválidos.';
          erroEl.style.display = 'block';
        }
      } catch (e) {
        console.error("O servidor devolveu HTML em vez de JSON:", texto);

        let erroMsg = "O Apps Script encontrou um erro interno ou bloqueou a requisição.";
        if (texto.includes('Aba de usuários não encontrada')) {
           erroMsg = "Aba USUARIOS não encontrada na planilha.";
        } else if (texto.includes('Acesso negado') || texto.includes('login')) {
           erroMsg = "Erro de autenticação. Verifique a implantação.";
        }

        erroEl.innerHTML = 'Erro no servidor.<br>' + erroMsg + '<br><small>Verifique as implantações do Apps Script e as permissões.</small>';
        erroEl.style.display = 'block';
      }
    })
    .catch(function (erro) {
      btn.disabled = false;
      btn.textContent = 'Entrar';
      erroEl.textContent = 'Erro ao conectar: ' + erro.message;
      erroEl.style.display = 'block';
      console.error('[Prevenir] Falha no login:', erro);
    });
}

document.getElementById('btnLogin').addEventListener('click', _executarLogin);

['usuario', 'senha'].forEach(function (id) {
  document.getElementById(id).addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      _executarLogin();
    }
  });
});

// ============================================================
// LOGOUT (Adaptado para localStorage)
// ============================================================

document.getElementById('btnSair').addEventListener('click', function () {
  localStorage.removeItem('usuarioLogado');
  localStorage.removeItem('permissoesLogado');
  
  usuarioAtual = '';
  permissoesAtuais = ['TODOS'];
  document.getElementById('usuario').value = '';
  document.getElementById('senha').value = '';
  _senhaAplicarEstado(false);
  mostrarLogin();
});

console.log('[Prevenir] app.js carregado (versão web).');
