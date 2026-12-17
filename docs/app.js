// Interface do painel Central de Sites (roda 100% no navegador).
import { GitHub, Dados, verificarUrl, REPO_PAINEL } from './github.js?v=202612021247';

const $ = (s) => document.querySelector(s);
const CHAVE_TOKEN = 'central-de-sites:token';
// Nome do token muda por aparelho e data, porque o GitHub não aceita nomes repetidos.
const APARELHO = /iPhone|iPad/.test(navigator.userAgent) ? 'iPhone' : /Android/.test(navigator.userAgent) ? 'Android' : 'Computador';
const LINK_TOKEN = 'https://github.com/settings/tokens/new?scopes=repo,workflow,delete_repo&description='
  + encodeURIComponent(`Central de Sites - ${APARELHO} ${new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`);

let gh = null;
let dados = null;     // instância de Dados
let sites = [];       // sites com estado ao vivo
const verificacoes = {};

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lerToken = () => { try { return localStorage.getItem(CHAVE_TOKEN) || ''; } catch { return ''; } };
const gravarToken = (t) => { try { t ? localStorage.setItem(CHAVE_TOKEN, t) : localStorage.removeItem(CHAVE_TOKEN); } catch { /* modo privado */ } };

function toast(msg, falha = false) {
  const el = document.createElement('div');
  el.className = 'toast' + (falha ? ' falha' : '');
  el.textContent = msg;
  $('#toasts').append(el);
  setTimeout(() => el.remove(), falha ? 9000 : 6000);
}

function modal({ titulo, corpo, ok = 'Confirmar', perigo = false, aoAbrir }) {
  const dlg = $('#modal');
  $('#modal-titulo').textContent = titulo;
  $('#modal-corpo').innerHTML = corpo;
  const btn = $('#modal-ok');
  btn.textContent = ok;
  btn.className = 'btn ' + (perigo ? 'perigo' : 'primario');
  aoAbrir?.(dlg);
  dlg.showModal();
  return new Promise((resolve) => {
    dlg.addEventListener('close', () => {
      resolve(dlg.returnValue === 'ok' ? new FormData($('#modal-form')) : null);
    }, { once: true });
  });
}

// ---------- Entrada / saída ----------
function mostrarEntrada(erro) {
  $('#tela-entrada').hidden = false;
  $('#aba-sites').hidden = true;
  $('#aba-historico').hidden = true;
  $('#abas').hidden = true;
  $('#conta').innerHTML = '';
  $('#link-token').href = LINK_TOKEN;
  $('#erro-entrada').hidden = !erro;
  $('#erro-entrada').textContent = erro || '';
}

$('#form-entrada').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const token = $('#campo-token').value.trim();
  $('#campo-token').value = '';
  if (token) await entrar(token);
});

async function entrar(token) {
  gh = new GitHub(token);
  try {
    const u = await gh.usuario();
    gravarToken(token);
    $('#tela-entrada').hidden = true;
    $('#abas').hidden = false;
    $('#aba-sites').hidden = false;
    $('#conta').innerHTML = `<img src="${esc(u.avatar_url)}" alt=""> <span>${esc(u.login)}</span> <button class="btn pequeno" id="btn-sair">Sair</button>`;
    $('#btn-sair').onclick = sair;
    dados = new Dados(gh, u.login);
    $('#lista').innerHTML = '<div class="vazio">Carregando seus sites…</div>';
    await dados.carregar();
    await carregarSites();
  } catch (e) {
    gh = null;
    if (e.status === 401) gravarToken('');
    mostrarEntrada(e.message);
  }
}

async function sair() {
  const ok = await modal({
    titulo: 'Sair deste aparelho?',
    corpo: '<p>O token é apagado deste aparelho. Para entrar de novo, você vai precisar de um token (pode criar outro).</p>',
    ok: 'Sair', perigo: true,
  });
  if (!ok) return;
  gravarToken('');
  gh = null; dados = null; sites = [];
  mostrarEntrada();
}

// ---------- Sites ----------
async function estadoDoSite(site) {
  try {
    const pages = await gh.pages(site.owner, site.repo);
    if (!pages) return { ...site, estado: 'sem-pages' };
    return {
      ...site,
      url: pages.html_url || site.url,
      estado: GitHub.estaEmManutencao(pages) ? 'desligado' : 'ligado',
      tipoPublicacao: pages.build_type === 'workflow' ? 'GitHub Actions' : `Branch ${pages.source?.branch ?? ''}`,
    };
  } catch (e) {
    return { ...site, estado: 'erro', erro: e.message };
  }
}

async function carregarSites() {
  $('#btn-atualizar').disabled = true;
  try {
    await dados.carregar();
    sites = await Promise.all(dados.dados.sites.map(estadoDoSite));
    desenhar();
    sites.forEach(verificar);
    completarCidades();
  } catch (e) {
    toast(e.message, true);
  } finally {
    $('#btn-atualizar').disabled = false;
  }
}

async function verificar(site) {
  if (!site.url) return;
  verificacoes[site.id] = await verificarUrl(site.url);
  const el = document.querySelector(`[data-resposta="${CSS.escape(site.id)}"]`);
  if (el) el.innerHTML = textoResposta(verificacoes[site.id]);
}

function textoResposta(v) {
  if (!v) return 'Testando…';
  if (v.erro) return `⚠ ${esc(v.erro)}`;
  const tipo = v.mostrandoManutencao ? 'mostrando manutenção' : v.ok ? 'respondendo' : `erro ${v.codigo}`;
  return `${v.ok ? '●' : '⚠'} ${tipo} · ${v.ms} ms`;
}

const ROTULO = { ligado: 'No ar', desligado: 'Desligado', erro: 'Erro', 'sem-pages': 'Pages desativado' };

// Miniatura: print do site gerado pelo robô do GitHub (workflow "Miniaturas dos sites"),
// guardado no branch "previas" do repositório do painel. Imagem leve, sem rodar o site.
let versaoPrevia = Math.floor(Date.now() / 600000); // renova o cache a cada 10 min
const urlPrevias = (arquivo) => `https://raw.githubusercontent.com/${encodeURIComponent(dados.owner)}/${REPO_PAINEL}/previas/${encodeURIComponent(arquivo)}`;
function previa(s) {
  const inicial = esc((s.cliente || s.repo).trim().charAt(0).toUpperCase());
  const img = `${urlPrevias(`${s.owner}__${s.repo}.jpg`)}?v=${versaoPrevia}`;
  const conteudo = `<span class="previa-inicial" aria-hidden="true">${inicial}</span><img src="${img}" alt="" loading="lazy" decoding="async">`;
  return s.url
    ? `<a class="previa" href="${esc(s.url)}" target="_blank" rel="noopener" title="Abrir ${esc(s.cliente)}" aria-label="Abrir ${esc(s.cliente)}">${conteudo}</a>`
    : `<div class="previa">${conteudo}</div>`;
}
// Sem print ainda (site novo ou repositório privado): fica a letra inicial.
$('#lista').addEventListener('error', (ev) => {
  if (ev.target.matches?.('.previa img')) ev.target.remove();
}, true);

// Pede ao robô prints novos (só dos sites indicados, ou de todos) e, quando ficarem
// prontos, troca as miniaturas sozinho — sem precisar tocar em Atualizar.
async function tirarPrints(lista = []) {
  const inicio = Date.now();
  await gh.gerarPrevias(dados.owner, lista.map((s) => s.repo));
  const nomes = lista.map((s) => `${s.owner}__${s.repo}`);
  for (let i = 0; i < 40; i++) { // até ~5 minutos
    await new Promise((r) => setTimeout(r, 8000));
    try {
      const indice = await fetch(`${urlPrevias('index.json')}?v=${Date.now()}`, { cache: 'no-store' }).then((r) => r.json());
      const pronto = (n) => indice[n] && Date.parse(indice[n]) > inicio - 60000;
      if (nomes.length ? nomes.every(pronto) : Object.keys(indice).some(pronto)) {
        versaoPrevia = Date.now();
        desenhar();
        return true;
      }
    } catch { /* robô ainda trabalhando */ }
  }
  return false;
}

// ---------- Cidade automática ----------
// Lê o próprio site e procura o endereço: "Barra Velha - SC", "Joinville/SC",
// ou o campo addressLocality (dados estruturados do Google).
const UFS = 'AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO';
const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
async function descobrirCidade(url) {
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) return '';
    const html = await r.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const texto = [doc.title, doc.querySelector('meta[name="description"]')?.content || '', doc.body?.textContent || ''].join('\n');
    const votos = {};
    const votar = (c, peso = 1) => { c = c.replace(/\s+/g, ' ').trim(); if (c.length > 2) votos[c] = (votos[c] || 0) + peso; };
    for (const m of html.matchAll(/"addressLocality"\s*:\s*"([^"]{2,40})"/g)) votar(m[1], 5);
    const P = '[A-ZÀ-Ý][a-zà-ÿ]+';
    const re = new RegExp(`(${P}(?:\\s+(?:d[aeo]s?\\s+)?${P}){0,3})\\s*(?:-|–|—|/|,)\\s*(?:${UFS})\\b`, 'gu');
    for (const m of texto.matchAll(re)) votar(m[1]);
    // Cidades já usadas no painel também contam, se aparecerem no texto.
    const t = semAcento(texto);
    for (const c of listaCidades(sites)) {
      if (c === SEM_CIDADE) continue;
      const n = t.split(semAcento(c)).length - 1;
      if (n) votar(c, n);
    }
    // "Centro Barra Velha" / "Itajuba Barra Velha": o bairro grudou na frente; conta para "Barra Velha".
    for (const a of Object.keys(votos)) {
      const b = Object.keys(votos).find((x) => x !== a && a.endsWith(` ${x}`));
      if (b) { votos[b] += votos[a]; delete votos[a]; }
    }
    let melhor = Object.entries(votos).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
    // Usa a grafia que já existe no painel (com acento certinho).
    const igual = listaCidades(sites).find((c) => semAcento(c) === semAcento(melhor));
    if (igual) melhor = igual;
    return melhor;
  } catch { return ''; }
}

// Sites sem cidade: tenta descobrir sozinho (uma vez por abertura do painel).
const jaTentado = new Set();
async function completarCidades() {
  for (const site of sites.filter((x) => !(x.cidade || '').trim() && x.url && !semCidade(x) && !jaTentado.has(x.id))) {
    jaTentado.add(site.id);
    const cidade = await descobrirCidade(site.url);
    if (!cidade) continue;
    try {
      await dados.alterar(`Descobre a cidade de ${site.id}`, (d) => {
        const x = d.sites.find((y) => y.id === site.id);
        if (x && !(x.cidade || '').trim()) x.cidade = cidade;
      });
      site.cidade = cidade;
      desenhar();
      toast(`📍 ${site.cliente}: cidade ${cidade}.`);
    } catch { /* tenta de novo na próxima vez */ }
  }
}

// ---------- Pendentes x Clientes ----------
// "pendente" = cliente ainda não confirmou; "cliente" = site já comprado.
const CHAVE_CATEGORIA = 'central-de-sites:categoria';
let categoria = (() => { try { return localStorage.getItem(CHAVE_CATEGORIA) || ''; } catch { return ''; } })();
// "meu" = o seu próprio site: sempre o primeiro dos Fixados, em todas as abas, e fora da contagem delas.
// "aguardando" = você mandou o site para o cliente e está esperando a resposta.
// "produto" = um produto seu (ex.: Mesa Pronta). Não tem cidade, porque não é de um cliente.
const SITUACOES = ['pendente', 'aguardando', 'cliente', 'produto', 'meu'];
const semCidade = (s) => ['produto', 'meu'].includes(situacaoDe(s));
const situacaoDe = (s) => (SITUACOES.includes(s.situacao) ? s.situacao : 'pendente');
const NOME_SITUACAO = { pendente: 'Pendentes', aguardando: 'Aguardando resposta', cliente: 'Clientes', produto: 'Produtos', meu: 'Meu site' };
const HIST_SITUACAO = {
  pendente: ['pendente', 'Voltou para pendentes'],
  aguardando: ['aguardando', 'Enviado ao cliente: aguardando resposta'],
  cliente: ['confirmado', 'Virou cliente'],
  produto: ['produto', 'Colocado em Produtos'],
  meu: ['meu', 'Marcado como meu site'],
};
const diasDesde = (iso) => Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 86400000));
const contar = (c) => sites.filter((s) => situacaoDe(s) === c).length;
const sitesDaCategoria = () => sites.filter((s) => situacaoDe(s) === categoria);

function desenharCategorias() {
  if (!['pendente', 'aguardando', 'cliente', 'produto'].includes(categoria)) categoria = contar('cliente') ? 'cliente' : 'pendente';
  document.querySelectorAll('#categorias .categoria').forEach((b) => {
    const ativa = b.dataset.categoria === categoria;
    b.classList.toggle('ativa', ativa);
    b.setAttribute('aria-selected', String(ativa));
    b.querySelector('.categoria-n').textContent = contar(b.dataset.categoria);
  });
  document.querySelectorAll('#pontos button').forEach((b) => b.classList.toggle('ativo', b.dataset.categoria === categoria));
}

function irParaCategoria(nova) {
  if (!nova || nova === categoria) return false;
  categoria = nova;
  try { localStorage.setItem(CHAVE_CATEGORIA, categoria); } catch { /* ok */ }
  desenhar();
  return true;
}

$('#pontos').addEventListener('click', (ev) => irParaCategoria(ev.target.closest('button')?.dataset.categoria));

$('#categorias').addEventListener('click', (ev) => {
  const b = ev.target.closest('.categoria');
  if (b) irParaCategoria(b.dataset.categoria);
});

// Arrastar o dedo para o lado vira a página: a tela acompanha o dedo. Para a esquerda vai
// para a próxima (Pendentes → Aguardando → Clientes → Produtos), para a direita volta.
const folha = $('#aba-sites');
const ORDEM = [...document.querySelectorAll('#categorias .categoria')].map((b) => b.dataset.categoria);
const vizinha = (dx) => ORDEM[ORDEM.indexOf(categoria) + (dx < 0 ? 1 : -1)];
const moverFolha = (x) => { folha.style.transform = x ? `translateX(${x}px)` : ''; };
let gesto = null;
let virando = false;

async function animarFolha(de, para, ms, easing) {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const a = folha.animate([{ transform: `translateX(${de}px)` }, { transform: `translateX(${para}px)` }], { duration: ms, easing, fill: 'forwards' });
    await Promise.race([a.finished, new Promise((r) => setTimeout(r, ms + 120))]);
    moverFolha(para);
    a.cancel();
  } else moverFolha(para);
}

async function soltar(g) {
  const nova = vizinha(g.dx);
  const vira = nova && (Math.abs(g.dx) > Math.min(90, window.innerWidth * 0.25) || (Math.abs(g.dx) > 30 && g.vel * Math.sign(g.dx) > 0.4));
  virando = true;
  try {
    if (!vira) { await animarFolha(g.x, 0, 200, 'ease-out'); return; }
    const fora = Math.sign(g.dx) * window.innerWidth;
    await animarFolha(g.x, fora, 170, 'ease-in');
    irParaCategoria(nova);
    if (window.scrollY > 0) window.scrollTo(0, 0);
    await animarFolha(-fora, 0, 260, 'cubic-bezier(.2, .8, .3, 1)');
  } finally {
    moverFolha(0);
    virando = false;
  }
}

document.addEventListener('touchstart', (ev) => {
  if (virando) return;
  if (gesto?.deLado) moverFolha(0);
  gesto = null;
  if (ev.touches.length !== 1 || !dados || folha.hidden || $('#modal').open) return;
  if (ev.target.closest('input, textarea, select, .chave, .cidades')) return;
  const t = ev.touches[0];
  // As beiradas ficam livres para o gesto de voltar do próprio celular.
  if (t.clientX < 16 || t.clientX > window.innerWidth - 16) return;
  gesto = { x0: t.clientX, y0: t.clientY, deLado: false, dx: 0, x: 0, vel: 0, quando: ev.timeStamp };
}, { passive: true });
document.addEventListener('touchmove', (ev) => {
  if (!gesto) return;
  if (ev.touches.length !== 1) { gesto = null; moverFolha(0); return; }
  const t = ev.touches[0];
  const dx = t.clientX - gesto.x0;
  if (!gesto.deLado) {
    // Só decide se é rolagem ou arrastada depois de o dedo andar um pouco: o começo sai torto.
    const dy = t.clientY - gesto.y0;
    if (Math.hypot(dx, dy) < 20) return;
    if (Math.abs(dy) > Math.abs(dx)) { gesto = null; return; }
    gesto.deLado = true;
  }
  if (ev.cancelable) ev.preventDefault();
  gesto.vel = (dx - gesto.dx) / Math.max(1, ev.timeStamp - gesto.quando);
  gesto.quando = ev.timeStamp;
  gesto.dx = dx;
  gesto.x = vizinha(dx) ? dx : dx / 4; // na primeira e na última página, a tela resiste
  moverFolha(gesto.x);
}, { passive: false });
// touchcancel conta como soltar: o Safari às vezes cancela o toque antes do fim.
for (const fim of ['touchend', 'touchcancel']) {
  document.addEventListener(fim, () => {
    const g = gesto;
    gesto = null;
    if (g?.deLado) soltar(g);
  });
}

// ---------- Cidades (seções) ----------
const SEM_CIDADE = 'Sem cidade';
const CHAVE_CIDADE = 'central-de-sites:cidade';
let cidadeAtiva = (() => { try { return localStorage.getItem(CHAVE_CIDADE) || ''; } catch { return ''; } })();
const cidadeDe = (s) => (s.cidade || '').trim() || SEM_CIDADE;
const ordenarCidades = (a, b) => (a === SEM_CIDADE) - (b === SEM_CIDADE) || a.localeCompare(b, 'pt-BR');
const listaCidades = (lista = sitesDaCategoria()) => [...new Set(lista.map(cidadeDe))].sort(ordenarCidades);

function desenharChips() {
  if (categoria === 'produto') { // produtos não são separados por cidade
    cidadeAtiva = '';
    $('#cidades').hidden = true;
    return;
  }
  const cidades = listaCidades();
  if (cidadeAtiva && !cidades.includes(cidadeAtiva)) cidadeAtiva = '';
  // Só vale a pena mostrar os filtros quando há mais de uma cidade.
  $('#cidades').hidden = cidades.length < 2;
  const chip = (valor, rotulo, n) => `<button class="chip ${cidadeAtiva === valor ? 'ativo' : ''}" data-cidade="${esc(valor)}">${esc(rotulo)} <span>${n}</span></button>`;
  const lista = sitesDaCategoria();
  $('#cidades').innerHTML = chip('', 'Todas', lista.length)
    + cidades.map((c) => chip(c, c, lista.filter((s) => cidadeDe(s) === c).length)).join('');
}

$('#cidades').addEventListener('click', (ev) => {
  const b = ev.target.closest('.chip');
  if (!b) return;
  cidadeAtiva = b.dataset.cidade;
  try { localStorage.setItem(CHAVE_CIDADE, cidadeAtiva); } catch { /* ok */ }
  desenharChips();
  filtrar();
});

// Busca e filtro de cidade só escondem/mostram cards, sem recarregar as miniaturas.
function filtrar() {
  const termo = $('#busca').value.trim().toLowerCase();
  let algum = false;
  document.querySelectorAll('#lista .grupo').forEach((grupo) => {
    const daCidade = !cidadeAtiva || grupo.dataset.cidade === cidadeAtiva || grupo.matches('.grupo-fixados');
    let visiveis = 0;
    grupo.querySelectorAll('.site').forEach((el) => {
      const s = sites.find((x) => x.id === el.dataset.id);
      const ok = daCidade && (!termo || `${s.cliente} ${s.id} ${s.url} ${s.notas} ${s.oferecer || ''} ${s.cidade || ''}`.toLowerCase().includes(termo));
      el.hidden = !ok;
      if (ok) visiveis++;
    });
    grupo.hidden = !visiveis;
    algum ||= visiveis > 0;
  });
  const aviso = $('#sem-resultado');
  if (aviso) { aviso.hidden = algum; aviso.textContent = termo ? `Nada encontrado para “${termo}”.` : 'Nenhum site nesta cidade.'; }
}

function cartao(s) {
  // Fixado visto de outra aba: mostra onde ele está, sem os botões que mudam a situação
  // ("Virou cliente" e "Não quis" só podem aparecer em Aguardando).
  const deOutraAba = situacaoDe(s) !== 'meu' && situacaoDe(s) !== categoria;
  const podeAlternar = s.estado === 'ligado' || s.estado === 'desligado';
  return `
    <article class="site ${s.estado}" data-id="${esc(s.id)}">
      <div class="site-topo">
        ${previa(s)}
        <div class="site-nome">
          <h3>${esc(s.cliente)}</h3>
          <div class="repo">${esc(s.id)}</div>
          <span class="pilula ${s.estado}">${ROTULO[s.estado] || s.estado}</span>
          ${situacaoDe(s) === 'meu' ? '<span class="cidade-btn meu-site">⭐ Meu site</span>' : semCidade(s) ? '<span class="cidade-btn meu-site">📦 Produto</span>' : (s.cidade || '').trim()
    ? `<button class="cidade-btn" data-acao="cidade" title="Mudar a cidade">📍 ${esc(s.cidade.trim())}</button>`
    : '<button class="cidade-btn falta" data-acao="cidade">📍 Adicionar cidade</button>'}
        </div>
        <label class="chave" title="${s.estado === 'ligado' ? 'Desligar site' : 'Ligar site'}">
          <input type="checkbox" data-acao="alternar" ${s.estado === 'ligado' ? 'checked' : ''} ${podeAlternar ? '' : 'disabled'}>
          <span></span>
        </label>
      </div>
      ${s.url ? `<a class="site-url" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url.replace(/^https?:\/\//, ''))} ↗</a>` : ''}
      <div class="site-info">
        <span data-resposta="${esc(s.id)}">${textoResposta(verificacoes[s.id])}</span>
        ${s.tipoPublicacao ? `<span>Publicação: ${esc(s.tipoPublicacao)}</span>` : ''}
        ${deOutraAba ? `<span class="na-aba">Está em ${NOME_SITUACAO[situacaoDe(s)]}</span>` : ''}
        ${situacaoDe(s) === 'aguardando' && s.aguardandoDesde ? `<span class="espera">⏳ ${(() => { const n = diasDesde(s.aguardandoDesde); return n ? `aguardando há ${n} dia${n > 1 ? 's' : ''}` : 'enviado hoje'; })()}</span>` : ''}
      </div>
      ${s.erro ? `<div class="site-notas" style="color:var(--off)">${esc(s.erro)}</div>` : ''}
      ${s.oferecer ? `<button class="site-notas site-oferecer" data-acao="anotar" title="Editar anotação"><strong>💡 Oferecer</strong>\n${esc(s.oferecer)}</button>` : ''}
      ${s.notas ? `<button class="site-notas" data-acao="anotar" title="Editar anotação">${esc(s.notas)}</button>` : ''}
      <div class="site-rodape">
        ${deOutraAba ? '' : { pendente: '<button class="btn pequeno" data-acao="aguardar">📨 Enviei ao cliente</button>'
      + '<button class="btn pequeno" data-acao="produto">📦 É produto</button>',
    aguardando: '<button class="btn pequeno confirmar" data-acao="confirmar">✓ Virou cliente</button>'
      + '<button class="btn pequeno nao-quis" data-acao="nao-quis">✕ Não quis</button>',
    cliente: '<button class="btn pequeno" data-acao="desconfirmar">↩ Voltar p/ pendentes</button>',
    produto: '<button class="btn pequeno" data-acao="desconfirmar">↩ Voltar p/ pendentes</button>' }[situacaoDe(s)] || ''}
        ${situacaoDe(s) === 'meu' ? '' : `<button class="btn pequeno ${s.fixado ? 'fixado' : ''}" data-acao="fixar">📌 ${s.fixado ? 'Desafixar' : 'Fixar'}</button>`}
        <button class="btn pequeno" data-acao="anotar">📝 Anotar</button>
        <button class="btn pequeno" data-acao="editar">Editar</button>
        <button class="btn pequeno" data-acao="testar">Testar</button>
        <a class="btn pequeno" href="https://github.com/${esc(s.id)}/settings/pages" target="_blank" rel="noopener">GitHub ↗</a>
        <button class="btn pequeno" data-acao="remover" style="margin-left:auto">Remover</button>
      </div>
    </article>`;
}

function desenhar() {
  desenharCategorias();
  const lista = sitesDaCategoria();
  $('#n-total').textContent = lista.length;
  $('#n-ligados').textContent = lista.filter((s) => s.estado === 'ligado').length;
  $('#n-desligados').textContent = lista.filter((s) => s.estado === 'desligado').length;
  desenharChips();

  if (!sites.length) {
    $('#lista').innerHTML = '<div class="vazio">Nenhum site no painel ainda.<br><br>Toque em <strong>+ Adicionar site</strong>.</div>';
    return;
  }
  // Fixados: aparecem em todas as abas, com o seu site primeiro. Na aba deles,
  // saem da seção da cidade para não repetir. Cada site só conta na aba dele.
  const porNome = (a, b) => a.cliente.localeCompare(b.cliente, 'pt-BR');
  const fixados = [
    ...sites.filter((s) => situacaoDe(s) === 'meu').sort(porNome),
    ...sites.filter((s) => s.fixado && situacaoDe(s) !== 'meu').sort(porNome),
  ];
  const soltos = lista.filter((s) => !s.fixado);
  const secaoFixados = fixados.length ? `
    <section class="grupo grupo-fixados" data-cidade="">
      <h2 class="grupo-titulo">📌 Fixados <small>${fixados.length} site${fixados.length > 1 ? 's' : ''}</small></h2>
      <div class="grupo-sites">${fixados.map(cartao).join('')}</div>
    </section>` : '';

  if (!lista.length) {
    $('#lista').innerHTML = secaoFixados + ({
      produto: '<div class="vazio">Nenhum produto ainda.<br><br>Em <strong>Pendentes</strong>, toque em <strong>📦 É produto</strong>.<br>Ou toque em <strong>+ Adicionar site</strong> e escolha <strong>Produtos</strong>.</div>',
      cliente: '<div class="vazio">Nenhum cliente confirmado ainda.<br><br>Em <strong>Aguardando</strong>, toque em <strong>✓ Virou cliente</strong> quando o cliente comprar o site.</div>',
      aguardando: '<div class="vazio">Nenhum site aguardando resposta.<br><br>Em <strong>Pendentes</strong>, toque em <strong>📨 Enviei ao cliente</strong> quando mandar o site para ele ver.<br>Ou, ao adicionar um site, escolha <strong>Aguardando resposta</strong>.</div>',
    }[categoria] || '<div class="vazio">Nenhum site pendente. 🎉<br><br>Sites novos que você adicionar aparecem aqui até o cliente confirmar.</div>');
    filtrar(); // a busca também vale para os fixados
    return;
  }

  $('#lista').innerHTML = secaoFixados + '<div class="vazio" id="sem-resultado" hidden></div>' + (categoria === 'produto' ? (soltos.length ? ['📦 Produtos'] : []) : listaCidades(soltos)).map((cidade) => {
    const daqui = soltos.filter((s) => categoria === 'produto' || cidadeDe(s) === cidade).sort((a, b) => a.cliente.localeCompare(b.cliente, 'pt-BR'));
    const fora = daqui.filter((s) => s.estado === 'desligado').length;
    return `
    <section class="grupo" data-cidade="${esc(cidade)}">
      <h2 class="grupo-titulo">${esc(cidade)}
        <small>${daqui.length} site${daqui.length > 1 ? 's' : ''}${fora ? ` · <span class="txt-off">${fora} desligado${fora > 1 ? 's' : ''}</span>` : ''}</small>
      </h2>
      <div class="grupo-sites">${daqui.map(cartao).join('')}</div>
    </section>`;
  }).join('');
  filtrar();
}

async function mudarSituacao(site, situacao) {
  const extra = situacao === 'aguardando' ? { aguardandoDesde: new Date().toISOString() } : {};
  await dados.alterar(`${NOME_SITUACAO[situacao]}: ${site.id}`, (d) => {
    const s = d.sites.find((x) => x.id === site.id);
    if (s) Object.assign(s, { situacao }, extra);
    Dados.registrar(d, site.id, HIST_SITUACAO[situacao][0], true, HIST_SITUACAO[situacao][1]);
  });
  Object.assign(site, { situacao }, extra);
  desenhar();
}

async function removerSite(site, mensagem) {
  await dados.alterar(`Remove ${site.id}`, (d) => {
    const velho = d.sites.find((x) => x.id === site.id);
    // guarda nome, cidade e notas para o caso de o site ser adicionado de novo
    if (velho) d.removidos = { ...(d.removidos || {}), [site.id]: { cliente: velho.cliente, notas: velho.notas, oferecer: velho.oferecer, cidade: velho.cidade } };
    d.sites = d.sites.filter((x) => x.id !== site.id);
    Dados.registrar(d, site.id, 'removido', true, mensagem);
  });
  sites = sites.filter((s) => s !== site);
  desenhar();
}

const acharSite = (el) => sites.find((s) => s.id === el.closest('.site').dataset.id);
const salvo = (id) => dados.dados.sites.find((s) => s.id === id);

$('#lista').addEventListener('click', async (ev) => {
  const alvo = ev.target.closest('[data-acao]');
  if (!alvo || alvo.dataset.acao === 'alternar') return;
  const site = acharSite(alvo);
  const acao = alvo.dataset.acao;

  if (acao === 'testar') {
    verificacoes[site.id] = null;
    document.querySelector(`[data-resposta="${CSS.escape(site.id)}"]`).textContent = 'Testando…';
    verificar(site);
  }

  if (acao === 'confirmar') {
    alvo.disabled = true;
    try {
      await mudarSituacao(site, 'cliente');
      toast(`⭐ ${site.cliente} agora está em Clientes.`);
    } catch (e) { toast(e.message, true); alvo.disabled = false; }
  }

  if (acao === 'produto') {
    alvo.disabled = true;
    try {
      await mudarSituacao(site, 'produto');
      toast(`📦 ${site.cliente} foi para Produtos.`);
    } catch (e) { toast(e.message, true); alvo.disabled = false; }
  }

  if (acao === 'fixar') {
    alvo.disabled = true;
    const fixado = !site.fixado;
    try {
      await dados.alterar(`${fixado ? 'Fixa' : 'Desafixa'} ${site.id}`, (d) => {
        const x = d.sites.find((y) => y.id === site.id);
        if (!x) throw new Error('Este site não está mais no painel. Toque em Atualizar.');
        x.fixado = fixado;
      });
      site.fixado = fixado;
      desenhar();
      toast(fixado ? `📌 ${site.cliente} fixado no topo de todas as abas.` : `${site.cliente} não está mais fixado. Ele fica só em ${NOME_SITUACAO[situacaoDe(site)]}.`);
    } catch (e) { toast(e.message, true); alvo.disabled = false; }
  }

  if (acao === 'anotar') {
    let rascunho = { oferecer: site.oferecer || '', notas: site.notas || '' };
    for (;;) {
      const f = await modal({
        titulo: `Anotações de ${site.cliente}`,
        ok: 'Salvar',
        corpo: `
          <label>💡 O que posso oferecer a mais<textarea name="oferecer" rows="5" placeholder="ex.: outro serviço ou produto, e quando oferecer">${esc(rascunho.oferecer)}</textarea></label>
          <label>📝 Outras anotações (contato, valor, vencimento)<textarea name="notas" rows="4">${esc(rascunho.notas)}</textarea></label>`,
      });
      if (!f) return;
      rascunho = { oferecer: f.get('oferecer').trim(), notas: f.get('notas').trim() };
      try {
        await dados.alterar(`Anotações de ${site.id}`, (d) => {
          const x = d.sites.find((y) => y.id === site.id);
          if (!x) throw new Error('Este site não está mais no painel. Toque em Atualizar.');
          Object.assign(x, rascunho);
        });
        Object.assign(site, rascunho);
        desenhar();
        toast(`📝 Anotações de ${site.cliente} salvas.`);
        return;
      } catch (e) {
        // Sem internet, por exemplo: reabre a janela com o texto, para não perder o que foi escrito.
        toast(`Não salvou: ${e.message}`, true);
      }
    }
  }

  if (acao === 'cidade') {
    const existentes = listaCidades(sites).filter((c) => c !== SEM_CIDADE);
    const atual = (site.cidade || '').trim();
    const f = await modal({
      titulo: `Cidade de ${site.cliente}`,
      ok: 'Salvar',
      corpo: `
        ${existentes.length ? `<p class="dica-cidade">Toque numa cidade:</p>
        <div class="escolha-cidades">${existentes.map((c) => `<label class="chip ${c === atual ? 'ativo' : ''}"><input type="radio" name="cidade" value="${esc(c)}" ${c === atual ? 'checked' : ''}>${esc(c)}</label>`).join('')}</div>` : ''}
        <label>${existentes.length ? 'Ou crie uma cidade nova' : 'Escreva a cidade'}<input name="nova" placeholder="ex.: Penha" autocomplete="off" autocapitalize="words"></label>
        ${atual ? '<label class="linha-check"><input type="checkbox" name="limpar"> Tirar a cidade deste site</label>' : ''}`,
      aoAbrir: (dlg) => {
        // Tocou numa cidade que já existe: salva na hora.
        dlg.querySelectorAll('input[name="cidade"]').forEach((r) => { r.onchange = () => $('#modal-ok').click(); });
        // Enter no campo de cidade nova salva (sem isso o Enter acionaria o Cancelar).
        dlg.querySelector('input[name="nova"]').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#modal-ok').click(); } };
      },
    });
    if (!f) return;
    const minusculas = new Set(['da', 'de', 'do', 'das', 'dos', 'e']);
    const nova = (f.get('nova') || '').trim().replace(/\s+/g, ' ').toLowerCase()
      .split(' ').map((p, i) => (i && minusculas.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1))).join(' ');
    let cidade = f.get('limpar') ? '' : nova || f.get('cidade') || atual;
    // "barra velha" escrito de novo vira a grafia que já existe ("Barra Velha").
    cidade = existentes.find((c) => c.localeCompare(cidade, 'pt-BR', { sensitivity: 'base' }) === 0) || cidade;
    if (cidade === atual) return;
    try {
      await dados.alterar(`Cidade de ${site.id}: ${cidade || 'nenhuma'}`, (d) => {
        const x = d.sites.find((y) => y.id === site.id);
        if (x) x.cidade = cidade;
      });
      site.cidade = cidade;
      jaTentado.add(site.id);
      desenhar();
      toast(cidade ? `📍 ${site.cliente} agora está em ${cidade}.` : `${site.cliente} ficou sem cidade.`);
    } catch (e) { toast(e.message, true); }
  }

  if (acao === 'aguardar') {
    alvo.disabled = true;
    try {
      await mudarSituacao(site, 'aguardando');
      toast(`📨 ${site.cliente} foi para Aguardando resposta.`);
    } catch (e) { toast(e.message, true); alvo.disabled = false; }
  }

  if (acao === 'nao-quis') {
    alvo.disabled = true;
    let apagado = false;
    try {
      const existe = await gh.conferirExclusao(site.owner, site.repo);
      const ok = await modal({
        titulo: `${site.cliente} não quis o site?`,
        corpo: existe
          ? `<p>Isso <strong>apaga o repositório inteiro do GitHub</strong>:</p>
            <p class="repo-apagar">${esc(site.id)}</p>
            <p>O código é apagado, o site <strong>sai do ar</strong> e some do painel.</p>
            <p style="color:var(--suave);font-size:14px">Não dá para desfazer pela Central. O GitHub costuma permitir recuperar em até 90 dias, mas não é garantido.</p>`
          : `<p>O repositório <strong>${esc(site.id)}</strong> já não existe mais no GitHub. O site só vai sair do painel.</p>`,
        ok: existe ? 'Apagar repositório' : 'Tirar do painel', perigo: true,
      });
      if (!ok) return;
      // Confere os dados mais novos: outro aparelho pode ter marcado como cliente.
      await dados.carregar();
      const atual = salvo(site.id);
      if (atual && situacaoDe(atual) !== 'aguardando') {
        throw new Error(`${site.cliente} não está mais em Aguardando. Nada foi apagado. Toque em Atualizar.`);
      }
      toast(`Apagando ${site.cliente}…`);
      await gh.apagarRepo(site.owner, site.repo);
      apagado = true;
      await removerSite(site, 'Cliente não quis: repositório apagado do GitHub');
      toast(`🗑 ${site.cliente}: repositório apagado e site fora do painel.`);
    } catch (e) {
      if (e.faltaPermissao) {
        await modal({
          titulo: 'Falta uma permissão',
          ok: 'Entendi',
          corpo: `<p>Nada foi apagado. O token deste aparelho ainda não pode apagar repositórios. Para liberar:</p>
            <ol class="passos">
              <li>Abra <a href="https://github.com/settings/tokens" target="_blank" rel="noopener">seus tokens no GitHub</a>.</li>
              <li>Toque no nome do token deste aparelho (<strong>Central de Sites - ${APARELHO}…</strong>).</li>
              <li>Marque <strong>delete_repo</strong>.</li>
              <li>No fim da página, toque em <strong>Update token</strong>. Não toque em Regenerate.</li>
            </ol>
            <p>O código do token continua o mesmo. Depois, volte aqui e toque em <strong>✕ Não quis</strong> de novo.</p>`,
        });
      } else if (apagado) {
        toast('O repositório foi apagado, mas o painel não atualizou. Toque em ✕ Não quis de novo para tirar o site da lista.', true);
      } else toast(e.message, true);
    } finally { alvo.disabled = false; }
  }

  if (acao === 'desconfirmar') {
    alvo.disabled = true;
    try {
      await mudarSituacao(site, 'pendente');
      toast(`↩ ${site.cliente} voltou para Pendentes.`);
    } catch (e) { toast(e.message, true); alvo.disabled = false; }
  }

  if (acao === 'editar') {
    const f = await modal({
      titulo: 'Editar site',
      ok: 'Salvar',
      corpo: `
        <label>Nome do cliente / site<input name="cliente" value="${esc(site.cliente)}" required></label>
        <label>Cidade<input name="cidade" value="${esc(site.cidade || '')}" list="lista-cidades" placeholder="ex.: Barra Velha" autocomplete="off"></label>
        <label>Situação<select name="situacao">
          <option value="pendente" ${situacaoDe(site) === 'pendente' ? 'selected' : ''}>Pendente (cliente ainda não confirmou)</option>
          <option value="aguardando" ${situacaoDe(site) === 'aguardando' ? 'selected' : ''}>Aguardando resposta do cliente</option>
          <option value="cliente" ${situacaoDe(site) === 'cliente' ? 'selected' : ''}>Cliente (site já comprado)</option>
          <option value="produto" ${situacaoDe(site) === 'produto' ? 'selected' : ''}>Produto meu (aba Produtos)</option>
          <option value="meu" ${situacaoDe(site) === 'meu' ? 'selected' : ''}>Meu site (sempre fixado, em todas as abas)</option>
        </select></label>
        <datalist id="lista-cidades">${listaCidades(sites).filter((c) => c !== SEM_CIDADE).map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
        <label>Anotações (ex.: vencimento, contato, valor)<textarea name="notas" rows="4">${esc(site.notas)}</textarea></label>`,
    });
    if (!f) return;
    const cliente = f.get('cliente').trim() || site.cliente;
    const notas = f.get('notas');
    // Reaproveita a grafia de uma cidade já existente (ex.: "barra velha" → "Barra Velha").
    const digitada = f.get('cidade').trim().replace(/\s+/g, ' ');
    const cidade = listaCidades(sites).find((c) => c.localeCompare(digitada, 'pt-BR', { sensitivity: 'base' }) === 0 && c !== SEM_CIDADE) || digitada;
    const situacao = SITUACOES.includes(f.get('situacao')) ? f.get('situacao') : 'pendente';
    const mudou = situacao !== situacaoDe(site);
    const [acaoHist, textoHist] = HIST_SITUACAO[situacao];
    const aguardandoDesde = mudou && situacao === 'aguardando' ? new Date().toISOString() : site.aguardandoDesde;
    try {
      await dados.alterar(`Edita ${site.id}`, (d) => {
        const s = d.sites.find((x) => x.id === site.id);
        if (s) Object.assign(s, { cliente, notas, cidade, situacao }, aguardandoDesde ? { aguardandoDesde } : {});
        if (mudou) Dados.registrar(d, site.id, acaoHist, true, textoHist);
      });
      Object.assign(site, { cliente, notas, cidade, situacao }, aguardandoDesde ? { aguardandoDesde } : {});
      desenhar();
      if (mudou) toast(`${site.cliente} foi para ${NOME_SITUACAO[situacao]}.`);
    } catch (e) { toast(e.message, true); }
  }

  if (acao === 'remover') {
    const ok = await modal({
      titulo: `Remover ${site.cliente} do painel?`,
      corpo: '<p>O site só sai desta lista. Nada é alterado no site e ele continua no estado em que está.</p>',
      ok: 'Remover', perigo: true,
    });
    if (!ok) return;
    try { await removerSite(site, 'Removido do painel (o site não foi alterado)'); } catch (e) { toast(e.message, true); }
  }
});

$('#lista').addEventListener('change', async (ev) => {
  const chk = ev.target.closest('[data-acao="alternar"]');
  if (!chk) return;
  const site = acharSite(chk);
  const desligar = !chk.checked;
  chk.checked = !chk.checked; // só muda de verdade se confirmar

  const ok = await modal({
    titulo: desligar ? `Desligar ${site.cliente}?` : `Ligar ${site.cliente}?`,
    corpo: desligar
      ? `<p>Os visitantes de <strong>${esc(site.url || site.id)}</strong> vão ver a página de manutenção.</p><p style="color:var(--suave);font-size:14px">O código do site não é apagado. Você pode religar quando quiser.</p>`
      : `<p>O site <strong>${esc(site.url || site.id)}</strong> volta a funcionar normalmente.</p>`,
    ok: desligar ? 'Desligar site' : 'Ligar site',
    perigo: desligar,
  });
  if (!ok) return;

  chk.disabled = true;
  try {
    let mensagem, avisos = [];
    if (desligar) {
      const html = await fetch('manutencao.html', { cache: 'no-store' }).then((r) => r.text());
      const r = await gh.desligar(site.owner, site.repo, html);
      mensagem = r.jaEstava ? 'Já estava desligado' : 'Página de manutenção publicada';
      await dados.alterar(`Desliga ${site.id}`, (d) => {
        const s = d.sites.find((x) => x.id === site.id);
        if (s && r.original) s.original = r.original;
        Dados.registrar(d, site.id, 'desligar', true, mensagem);
      });
    } else {
      const r = await gh.ligar(site.owner, site.repo, salvo(site.id)?.original);
      avisos = r.avisos;
      mensagem = r.jaEstava ? 'Já estava ligado' : 'Site restaurado';
      await dados.alterar(`Liga ${site.id}`, (d) => {
        const s = d.sites.find((x) => x.id === site.id);
        if (s && !r.jaEstava) s.original = null;
        Dados.registrar(d, site.id, 'ligar', true, [mensagem, ...avisos].join(' '));
      });
    }
    toast(mensagem + '. O GitHub pode levar de 1 a 10 minutos para atualizar.');
    avisos.forEach((a) => toast(a, true));
    site.estado = desligar ? 'desligado' : 'ligado';
    desenhar();
  } catch (e) {
    toast(e.message, true);
    dados.alterar(`Falha ${site.id}`, (d) => Dados.registrar(d, site.id, desligar ? 'desligar' : 'ligar', false, e.message)).catch(() => {});
    chk.disabled = false;
  }
});

// ---------- Adicionar site ----------
$('#btn-adicionar').addEventListener('click', async () => {
  let descobertos = [];
  const f = await modal({
    titulo: 'Adicionar sites',
    ok: 'Adicionar selecionados',
    corpo: `
      <p style="margin:0;color:var(--suave);font-size:14px">Repositórios da sua conta com site publicado:</p>
      <input type="search" id="filtro-desc" placeholder="Filtrar…">
      <div class="descobertos" id="descobertos"><div style="padding:14px;color:var(--suave)">Procurando no GitHub…</div></div>
      <details>
        <summary style="cursor:pointer;color:var(--suave);font-size:14px">Não achou? Adicionar manualmente</summary>
        <label style="margin-top:10px">Repositório (dono/nome)<input name="manual" placeholder="ex.: minhaempresa/site-cliente" autocapitalize="off"></label>
      </details>
      <label>Colocar em<select name="destino">
        <option value="pendente" ${categoria === 'pendente' ? 'selected' : ''}>Pendentes</option>
        <option value="aguardando" ${categoria === 'aguardando' ? 'selected' : ''}>Aguardando resposta (já mandei ao cliente)</option>
        <option value="cliente" ${categoria === 'cliente' ? 'selected' : ''}>Clientes (já comprou)</option>
        <option value="produto" ${categoria === 'produto' ? 'selected' : ''}>Produtos (é um produto meu)</option>
      </select></label>`,
    aoAbrir: () => {
      const jaTem = new Set(dados.dados.sites.map((s) => s.id));
      gh.reposComPages().then((lista) => {
        descobertos = lista.filter((r) => !jaTem.has(`${r.owner}/${r.repo}`));
        $('#descobertos').innerHTML = descobertos.length
          ? descobertos.map((r, i) => `<label class="descoberto" data-nome="${esc(`${r.owner}/${r.repo}`.toLowerCase())}"><input type="checkbox" name="sel" value="${i}"> <span>${esc(r.owner)}/<strong>${esc(r.repo)}</strong>${r.privado ? ' 🔒' : ''}</span><small>${new Date(r.atualizado).toLocaleDateString('pt-BR')}</small></label>`).join('')
          : '<div style="padding:14px;color:var(--suave)">Nenhum site novo encontrado. Todos já estão no painel.</div>';
      }).catch((e) => { $('#descobertos').innerHTML = `<div style="padding:14px;color:var(--off)">${esc(e.message)}</div>`; });
      $('#filtro-desc').oninput = (e) => {
        const t = e.target.value.toLowerCase();
        document.querySelectorAll('.descoberto').forEach((el) => { el.hidden = !el.dataset.nome.includes(t); });
      };
    },
  });
  if (!f) return;

  const alvos = f.getAll('sel').map((i) => descobertos[i]);
  const manual = (f.get('manual') || '').trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, '');
  if (manual) {
    const [owner, repo] = manual.split('/');
    if (owner && repo) alvos.push({ owner, repo });
    else toast('Formato manual inválido. Use dono/nome.', true);
  }
  const destino = ['aguardando', 'cliente', 'produto'].includes(f.get('destino')) ? f.get('destino') : 'pendente';
  const novos = [];
  for (const r of alvos) {
    try {
      const pages = await gh.pages(r.owner, r.repo);
      if (!pages) { toast(`${r.owner}/${r.repo}: não tem GitHub Pages ativo.`, true); continue; }
      novos.push({ id: `${r.owner}/${r.repo}`, owner: r.owner, repo: r.repo, cliente: r.repo, notas: '', situacao: destino, ...(destino === 'aguardando' ? { aguardandoDesde: new Date().toISOString() } : {}), url: pages.html_url, original: null, adicionadoEm: new Date().toISOString() });
    } catch (e) { toast(`${r.owner}/${r.repo}: ${e.message}`, true); }
  }
  if (!novos.length) return;
  if (destino !== 'produto') toast('Procurando a cidade no site…');
  if (destino !== 'produto') await Promise.all(novos.map(async (n) => { n.cidade = await descobrirCidade(n.url); }));
  try {
    await dados.alterar(`Adiciona ${novos.length} site(s)`, (d) => {
      for (const n of novos) {
        if (d.sites.some((s) => s.id === n.id)) continue;
        const antigo = d.removidos && d.removidos[n.id];
        if (antigo) {
          if (antigo.cliente) n.cliente = antigo.cliente;
          if (antigo.notas) n.notas = antigo.notas;
          if (antigo.oferecer) n.oferecer = antigo.oferecer;
          if (antigo.cidade && !n.cidade) n.cidade = antigo.cidade;
          delete d.removidos[n.id];
        }
        d.sites.push(n);
        Dados.registrar(d, n.id, 'adicionado', true, 'Site adicionado ao painel');
      }
    });
    const cidades = novos.map((n) => n.cidade).filter(Boolean);
    toast(`${novos.length} site(s) adicionado(s) em ${NOME_SITUACAO[destino]}.${destino === 'produto' ? '' : cidades.length ? ` 📍 ${[...new Set(cidades)].join(', ')}` : ' Cidade não encontrada: toque em Editar para escolher.'}`);
    await carregarSites();
    toast('🖼 Tirando o print… aparece sozinho em 1 minuto, mais ou menos.');
    tirarPrints(novos).then((ok) => ok && toast('🖼 Print pronto!')).catch(() => {});
  } catch (e) { toast(e.message, true); }
});

// ---------- Histórico ----------
const NOME_ACAO = { ligar: '🟢 Ligar', desligar: '🔴 Desligar', adicionado: '➕ Adicionado', removido: '➖ Removido', confirmado: '⭐ Virou cliente', pendente: '↩ Voltou p/ pendentes', meu: '⭐ Meu site', aguardando: '📨 Aguardando resposta', produto: '📦 Foi p/ Produtos' };
async function carregarHistorico() {
  try { await dados.carregar(); } catch (e) { toast(e.message, true); }
  const h = dados.dados.historico.slice(0, 200);
  $('#historico').innerHTML = h.length
    ? h.map((x) => `<tr><td>${new Date(x.quando).toLocaleString('pt-BR')}</td><td>${esc(x.site)}</td><td>${NOME_ACAO[x.acao] || esc(x.acao)}</td><td class="${x.ok ? '' : 'falha'}">${x.ok ? '' : '✖ '}${esc(x.mensagem)}</td></tr>`).join('')
    : '<tr><td colspan="4" style="text-align:center;color:var(--suave);padding:30px">Nenhuma ação registrada ainda.</td></tr>';
}

// ---------- Abas e início ----------
document.querySelectorAll('.aba').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('.aba').forEach((x) => x.classList.toggle('ativa', x === b));
  $('#aba-sites').hidden = b.dataset.aba !== 'sites';
  $('#aba-historico').hidden = b.dataset.aba !== 'historico';
  if (b.dataset.aba === 'historico') carregarHistorico();
}));
$('#busca').addEventListener('input', filtrar);
$('#btn-atualizar').addEventListener('click', carregarSites);
$('#btn-prints').addEventListener('click', async () => {
  const btn = $('#btn-prints');
  btn.disabled = true;
  try {
    const espera = tirarPrints();
    toast('Tirando novos prints dos sites. As miniaturas trocam sozinhas em 1 ou 2 minutos.');
    if (await espera) toast('🖼 Prints atualizados!');
  } catch (e) { toast(e.message, true); }
  finally { btn.disabled = false; }
});

const tokenSalvo = lerToken();
if (tokenSalvo) entrar(tokenSalvo);
else mostrarEntrada();
