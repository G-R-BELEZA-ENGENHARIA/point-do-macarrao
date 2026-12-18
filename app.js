/* Cardapio digital do Point do Macarrao.
   Dados: planilha do Google (config.js) com copia embutida (dados.js). Sem servidor. */
(function () {
  'use strict';

  // ---------- utilidades
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function norm(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); }
  function slug(s) { return norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function num(v) {
    if (typeof v === 'number') return v;
    var t = String(v == null ? '' : v).replace(/[^\d,.-]/g, '');
    if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    return parseFloat(t) || 0;
  }
  function sim(v) { return !/^(n|0|f|esg)/.test(norm(v)); }          // vazio conta como SIM
  function brl(n) { return 'R$ ' + (Math.round(n * 100) / 100).toFixed(2).replace('.', ','); }
  function txt(v) { return String(v == null ? '' : v).trim(); }
  function guarda(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } }
  function le(k, padrao) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? padrao : v; } catch (e) { return padrao; } }
  function h(tag, props) {
    var e = document.createElement(tag), k, v, i;
    for (k in (props || {})) {
      v = props[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'data') for (i in v) e.dataset[i] = v[i];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (k in e) e[k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (c) { if (c != null && c !== false) e.append(c); });
    return e;
  }
  var toastT;
  function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2200); }
  function copia(texto, okMsg) {
    var feito = function () { toast(okMsg || 'Copiado'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(feito, function () { toast('Não deu para copiar'); });
    else toast('Não deu para copiar');
  }

  // capa e tema de cada categoria (categoria nova na planilha funciona sem capa)
  var CAT = {
    'monte seu macarrao': { img: 'cat-macarrao' }, 'sanduiches': { img: 'cat-sanduiches' }, 'hamburguer gourmet': { img: 'cat-burger' },
    'jantinha gourmet': { img: 'cat-jantinha' }, 'batatas': { img: 'cat-batatas' }, 'porcoes': { img: 'cat-carne' },
    'bolo no pote': { img: 'cat-bolo' }, 'acai': { tema: 'acai' }
  };
  var PREFIXO = { 'acai': 'Açaí ' };   // "Tropical" vira "Açaí Tropical" no texto do pedido

  // ---------- estado
  var M = { cats: [], grupos: {}, cfg: {}, itens: {} };
  var dadosAtuais = null, pendente = null;
  var carrinho = le('pdm_carrinho', []);      // [{id, v, ops:{grupo:[nomes]}, obs, qtd}]
  var balcao = !!le('pdm_balcao', false);
  var cliente = le('pdm_cliente', {});
  var pilha = [], ignoraPop = false;

  // ---------- modelo a partir das linhas (planilha ou copia embutida)
  function monta(d) {
    var grupos = {}, cats = [], idx = {}, itens = {};
    (d.opcoes || []).forEach(function (r) {
      var k = norm(r.grupo), nome = txt(r.opcao);
      if (!k || !nome || !sim(r.disponivel)) return;
      var g = grupos[k] || (grupos[k] = { nome: txt(r.grupo), uma: /^u/.test(norm(r.escolha)), obrig: /^s/.test(norm(r.obrigatorio)), ops: [] });
      g.ops.push({ nome: nome, preco: Math.max(0, num(r.preco)) });
    });
    (d.cardapio || []).forEach(function (r) {
      var cn = txt(r.categoria), nome = txt(r.item), preco = num(r.preco);
      if (!cn || !nome) return;
      var c = idx[norm(cn)];
      if (!c) { c = idx[norm(cn)] = { nome: cn, id: 'c-' + slug(cn), itens: [], mapa: {} }; cats.push(c); }
      var it = c.mapa[norm(nome)];
      if (!it) { it = c.mapa[norm(nome)] = { id: slug(cn) + '/' + slug(nome), nome: nome, cat: cn, desc: '', vars: [], grupos: [], foto: '' }; c.itens.push(it); }
      if (!it.desc && txt(r.descricao)) it.desc = txt(r.descricao);
      txt(r.grupos).split(';').forEach(function (g) { var k = norm(g); if (k && grupos[k] && it.grupos.indexOf(k) < 0) it.grupos.push(k); });
      var f = txt(r.foto);
      if (!it.foto && f) it.foto = /^https:\/\//.test(f) ? f : 'img/' + (f.indexOf('.') > 0 ? f : f + '.webp');
      if (preco > 0 && sim(r.disponivel)) it.vars.push({ nome: txt(r.opcao), preco: preco });
    });
    cats.forEach(function (c) { c.itens = c.itens.filter(function (it) { if (it.vars.length) itens[it.id] = it; return it.vars.length; }); });
    var cfg = {}, k, pad = (window.PDM_PADRAO || {}).config || {};
    for (k in pad) cfg[k] = pad[k];
    for (k in (d.config || {})) cfg[norm(k)] = txt(d.config[k]);
    return { cats: cats.filter(function (c) { return c.itens.length; }), grupos: grupos, cfg: cfg, itens: itens };
  }
  function resolve(l) {
    var it = M.itens[l.id]; if (!it) return null;
    var v = null, i;
    for (i = 0; i < it.vars.length; i++) if (it.vars[i].nome === (l.v || '')) v = it.vars[i];
    if (!v) return null;
    var unit = v.preco, partes = [];
    it.grupos.forEach(function (gk) {
      var g = M.grupos[gk], esc = (l.ops && l.ops[gk]) || [];
      var achados = g.ops.filter(function (o) { return esc.indexOf(o.nome) >= 0; });
      if (!achados.length) return;
      achados.forEach(function (o) { unit += o.preco; });
      partes.push({ g: g.nome, ops: achados });
    });
    return { it: it, v: v, unit: unit, partes: partes, total: unit * l.qtd };
  }
  function nomePedido(r) { return (PREFIXO[norm(r.it.cat)] || '') + r.it.nome + (r.v.nome ? ' (' + r.v.nome + ')' : ''); }
  function detalhe(r, l, comPreco) {
    var out = r.partes.map(function (p) { return p.g + ': ' + p.ops.map(function (o) { return o.nome + (comPreco && o.preco ? ' (+' + brl(o.preco) + ')' : ''); }).join(', '); });
    if (l.obs) out.push('Obs.: ' + l.obs);
    return out;
  }
  function salvaCarrinho() { guarda('pdm_carrinho', carrinho); }

  // ---------- leitura da planilha (JSONP do Google, sem servidor)
  function tabela(t) {
    var cols = t.cols.map(function (c) { return norm(c.label).replace(/\s+/g, '_'); }), linhas = t.rows;
    if (!cols.some(Boolean) && linhas.length) { cols = (linhas[0].c || []).map(function (c) { return norm(c && c.v).replace(/\s+/g, '_'); }); linhas = linhas.slice(1); }
    return linhas.map(function (r) { var o = {}; (r.c || []).forEach(function (c, i) { if (cols[i]) o[cols[i]] = c && c.v != null ? c.v : ''; }); return o; });
  }
  function leAba(id, aba) {
    return new Promise(function (ok, erro) {
      var cb = '__pdm_' + aba + '_' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), s = document.createElement('script');
      var fim = function (f, v) { clearTimeout(t); window[cb] = function () {}; s.remove(); f(v); };
      var t = setTimeout(function () { fim(erro, new Error('tempo')); }, 9000);
      window[cb] = function (r) { if (r && r.status === 'ok' && r.table) fim(ok, tabela(r.table)); else fim(erro, new Error('resposta')); };
      s.onerror = function () { fim(erro, new Error('rede')); };
      s.src = 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(id) + '/gviz/tq?tqx=out:json;responseHandler:' + cb + '&headers=1&sheet=' + aba + '&_=' + Date.now();
      document.head.appendChild(s);
    });
  }
  function lePlanilha(id) {
    return Promise.all([leAba(id, 'Cardapio'), leAba(id, 'Opcoes'), leAba(id, 'Config')]).then(function (r) {
      var cfg = {};
      r[2].forEach(function (l) { if (txt(l.chave)) cfg[norm(l.chave)] = txt(l.valor); });
      if (!r[0].some(function (l) { return txt(l.item) && num(l.preco) > 0; })) throw new Error('planilha sem itens');
      return { cardapio: r[0], opcoes: r[1], config: cfg };
    });
  }
  var ultimaLeitura = 0;
  function atualiza() {
    if (!window.PDM_PLANILHA) return;
    ultimaLeitura = Date.now();
    lePlanilha(window.PDM_PLANILHA).then(function (d) {
      if (JSON.stringify(d) === JSON.stringify(dadosAtuais)) return;
      guarda('pdm_dados', d);
      if (pilha.length) pendente = d; else aplica(d);
    }).catch(function () { /* fica com o que ja esta na tela */ });
  }
  function aplica(d) {
    dadosAtuais = d; M = monta(d);
    var antes = carrinho.length;
    carrinho = carrinho.filter(function (l) { return resolve(l); });
    if (carrinho.length < antes) { salvaCarrinho(); toast('Um item do seu pedido saiu do cardápio'); }
    desenha();
  }

  // ---------- cardapio na tela
  function cartao(it) {
    var precos = it.vars.map(function (v) { return v.preco; }), min = Math.min.apply(null, precos);
    var varia = precos.some(function (p) { return p !== min; }), simples = it.vars.length === 1 && !it.grupos.some(function (gk) { return M.grupos[gk].obrig; });
    return h('div', { class: 'item', data: { id: it.id, busca: norm(it.nome + ' ' + it.desc + ' ' + it.cat) } },
      h('button', { class: 'abre', onclick: function () { abreItem(it); }, 'aria-label': it.nome + ', ' + (varia ? 'a partir de ' : '') + brl(min) },
        h('span', { class: 'corpo' },
          h('span', { class: 'nome', text: it.nome }),
          it.desc ? h('span', { class: 'desc', text: it.desc }) : null,
          h('span', { class: 'pe' }, varia ? h('span', { class: 'apartir', text: 'a partir de' }) : null, h('span', { class: 'preco', text: brl(min) }))),
        it.foto ? h('img', { class: 'foto', src: it.foto, alt: '', loading: 'lazy' }) : null),
      h('button', { class: 'mais', text: '+', 'aria-label': 'Adicionar ' + it.nome, onclick: function () {
        if (!simples) return abreItem(it);
        poe({ id: it.id, v: it.vars[0].nome, ops: {}, obs: '', qtd: 1 }); toast(it.nome + ' no pedido');
      } }),
      h('span', { class: 'qtd', hidden: true }));
  }
  function desenha() {
    var lista = $('#lista'), nav = $('#cats');
    lista.textContent = ''; nav.textContent = '';
    M.cats.forEach(function (c, i) {
      var meta = CAT[norm(c.nome)] || {};
      lista.append(h('section', { class: 'secao' + (meta.tema ? ' ' + meta.tema : ''), id: c.id },
        meta.img ? h('div', { class: 'capa' }, h('img', { src: 'img/' + meta.img + '.webp', alt: '', loading: i ? 'lazy' : 'eager' }))
                 : meta.tema ? h('div', { class: 'capa capa-' + meta.tema }) : null,
        h('h2', { text: c.nome }),
        h('div', { class: 'grade' }, c.itens.map(cartao))));
      nav.append(h('button', { class: 'cat-chip' + (i ? '' : ' ativa'), text: c.nome, data: { alvo: c.id }, onclick: function () {
        var s = document.getElementById(c.id); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } }));
    });
    observa(); filtra(); atualizaBarra(); cabecalho();
  }
  var obs;
  function observa() {
    if (obs) obs.disconnect();
    if (!('IntersectionObserver' in window)) return;
    obs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        $$('.cat-chip').forEach(function (c) {
          var a = c.dataset.alvo === e.target.id; c.classList.toggle('ativa', a);
          if (a) { var n = $('#cats'); n.scrollLeft = c.offsetLeft - n.clientWidth / 2 + c.clientWidth / 2; }
        });
      });
    }, { rootMargin: '-135px 0px -62% 0px' });
    $$('.secao').forEach(function (s) { obs.observe(s); });
  }
  function filtra() {
    var q = norm($('#busca').value).split(/\s+/).filter(Boolean), algum = false;
    $$('.secao').forEach(function (sec) {
      var n = 0;
      $$('.item', sec).forEach(function (c) { var ok = q.every(function (p) { return c.dataset.busca.indexOf(p) >= 0; }); c.hidden = !ok; if (ok) n++; });
      sec.hidden = !n; if (n) algum = true;
    });
    $('#vazio').hidden = algum;
  }
  function cabecalho() {
    var c = M.cfg, infos = $('#infos'), rod = $('#rodapeInfo'), aberto = sim(c.aceitando_pedidos);
    infos.textContent = '';
    infos.append(h('span', { class: 'info ' + (aberto ? 'ok' : 'nao'), text: aberto ? 'Recebendo pedidos' : 'Pedidos fechados agora' }));
    if (c.horario) infos.append(h('span', { class: 'info', text: c.horario }));
    if (c.tempo_estimado) infos.append(h('span', { class: 'info', text: 'Entrega: ' + c.tempo_estimado }));
    var av = $('#aviso'); av.hidden = !c.aviso; av.textContent = c.aviso || '';
    rod.textContent = '';
    rod.append(h('p', { text: (c.nome || 'Point do Macarrão') + (c.slogan ? ' · ' + c.slogan : '') }));
    if (c.endereco) rod.append(h('p', { text: c.endereco }));
    if (c.horario) rod.append(h('p', { text: c.horario }));
    if (c.instagram) rod.append(h('p', null, h('a', { href: 'https://instagram.com/' + encodeURIComponent(c.instagram.replace(/^@/, '')), target: '_blank', rel: 'noopener', text: '@' + c.instagram.replace(/^@/, '') })));
    document.body.classList.toggle('balcao', balcao);
    $('#faixaBalcao').hidden = !balcao;
    $('#btBalcao').hidden = balcao;
  }

  // ---------- pedido (carrinho)
  function contas() {
    var sub = 0, taxa = 0, combinar = false;
    carrinho.forEach(function (l) { var r = resolve(l); if (r) sub += r.total; });
    if (!balcao && cliente.modo === 'entrega') { if (txt(M.cfg.taxa_entrega) === '') combinar = true; else taxa = num(M.cfg.taxa_entrega); }
    return { sub: sub, taxa: taxa, combinar: combinar, total: sub + taxa };
  }
  function poe(l) {
    var chave = function (x) { return JSON.stringify([x.id, x.v, x.ops, x.obs]); }, k = chave(l), igual = null;
    carrinho.forEach(function (x) { if (chave(x) === k) igual = x; });
    if (igual) igual.qtd += l.qtd; else carrinho.push(l);
    salvaCarrinho(); atualizaBarra(true);
  }
  function atualizaBarra(pulo) {
    var n = 0, porItem = {}, b = $('#barra');
    carrinho.forEach(function (l) { n += l.qtd; porItem[l.id] = (porItem[l.id] || 0) + l.qtd; });
    b.hidden = !n;
    $('#barraN').textContent = n;
    $('#barraTxt').textContent = balcao ? 'Fechar pedido' : 'Ver pedido';
    $('#barraT').textContent = brl(contas().sub);
    if (pulo && n) { b.classList.remove('pulo'); void b.offsetWidth; b.classList.add('pulo'); }
    $$('.item').forEach(function (c) { var q = porItem[c.dataset.id] || 0, e = $('.qtd', c); e.hidden = !q; e.textContent = q; c.classList.toggle('tem', !!q); });
  }

  // ---------- folhas (janelas de baixo); o botao Voltar do celular fecha
  function abre(id) {
    var f = document.getElementById(id); if (pilha.indexOf(f) >= 0) return; f.hidden = false; void f.offsetWidth; f.classList.add('aberta');
    document.body.classList.add('travado'); pilha.push(f);
    try { history.pushState({ pdm: id }, ''); } catch (e) { /* segue sem historico */ }
  }
  function fecha(viaVoltar) {
    var f = pilha.pop(); if (!f) return;
    f.classList.remove('aberta'); setTimeout(function () { if (pilha.indexOf(f) < 0) f.hidden = true; }, 240);
    if (!pilha.length) { document.body.classList.remove('travado'); if (pendente) { var d = pendente; pendente = null; aplica(d); } }
    if (!viaVoltar && history.state && history.state.pdm) { ignoraPop = true; history.back(); }
  }
  window.addEventListener('popstate', function () { if (ignoraPop) { ignoraPop = false; return; } if (pilha.length) fecha(true); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pilha.length) fecha(); });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-fecha]')) fecha(); });

  // ---------- folha do item
  var atual = null;
  function rotuloVar(it) {
    var nomes = it.vars.map(function (v) { return norm(v.nome); }).join(' ');
    if (/\d\s*(ml|l|g|kg)\b|pequen|grande|medi/.test(nomes)) return 'Tamanho';
    if (/sabor/.test(norm(it.desc))) return 'Sabor';
    return 'Opção';
  }
  function grupoUI(k, titulo, uma, obrig, ops, cheio) {
    var caixa = h('div', { class: 'ops' + (ops.length > 6 ? ' duas' : '') });
    var g = h('div', { class: 'grupo', data: { k: k } },
      h('div', { class: 'tit' }, h('span', { text: titulo }), h('span', { class: 'tag' + (obrig ? ' obrig' : ''), text: obrig ? 'obrigatório' : 'opcional' })), caixa);
    ops.forEach(function (o) {
      var inp = h('input', { type: uma ? 'radio' : 'checkbox', name: 'g_' + k, value: o.nome });
      inp.addEventListener('change', function () {
        var marc = $$('input', g).filter(function (x) { return x.checked; }).map(function (x) { return x.value; });
        if (k === '__v') atual.v = marc.length ? marc[0] : null; else atual.ops[k] = marc;
        $$('.op', g).forEach(function (lb) { lb.classList.toggle('marc', $('input', lb).checked); });
        g.classList.remove('falta'); atualizaItem();
      });
      caixa.append(h('label', { class: 'op' }, inp, h('span', { class: 'n', text: o.nome }), o.preco ? h('span', { class: 'p', text: (cheio ? '' : '+ ') + brl(o.preco) }) : null));
    });
    return g;
  }
  function abreItem(it) {
    atual = { it: it, v: it.vars.length === 1 ? it.vars[0].nome : null, ops: {}, qtd: 1, faltas: [] };
    var m = $('#itemMiolo'); m.textContent = '';
    $('#itemNome').textContent = it.nome;
    if (it.foto) m.append(h('img', { class: 'fotona', src: it.foto, alt: '' }));
    if (it.desc) m.append(h('p', { class: 'descricao', text: it.desc }));
    if (it.vars.length > 1) m.append(grupoUI('__v', rotuloVar(it), true, true, it.vars, true));
    it.grupos.forEach(function (gk) { var g = M.grupos[gk]; m.append(grupoUI(gk, g.nome, g.uma, g.obrig, g.ops)); });
    m.append(h('label', { class: 'campo' }, h('span', { text: 'Alguma observação?' }), h('textarea', { id: 'itemObs', rows: 2, maxLength: 200, placeholder: 'Ex.: sem tomate, bem passado' })));
    atualizaItem(); abre('folhaItem'); m.scrollTop = 0;
  }
  function atualizaItem() {
    var it = atual.it, faltas = [];
    if (atual.v == null) faltas.push('__v');
    it.grupos.forEach(function (gk) { if (M.grupos[gk].obrig && !(atual.ops[gk] || []).length) faltas.push(gk); });
    atual.faltas = faltas;
    $('#itemQtd').textContent = atual.qtd;
    var b = $('#itemAdd'); b.classList.toggle('off', !!faltas.length);
    if (faltas.length) { b.textContent = 'Escolha: ' + (faltas[0] === '__v' ? rotuloVar(it).toLowerCase() : M.grupos[faltas[0]].nome.toLowerCase()); return; }
    var r = resolve({ id: it.id, v: atual.v, ops: atual.ops, qtd: atual.qtd });
    b.textContent = 'Adicionar  ·  ' + brl(r ? r.total : 0);
  }
  $('#itemMenos').addEventListener('click', function () { if (atual && atual.qtd > 1) { atual.qtd--; atualizaItem(); } });
  $('#itemMais').addEventListener('click', function () { if (atual && atual.qtd < 50) { atual.qtd++; atualizaItem(); } });
  $('#itemAdd').addEventListener('click', function () {
    if (!atual) return;
    if (atual.faltas.length) {
      var g = $$('.grupo', $('#itemMiolo')).filter(function (x) { return x.dataset.k === atual.faltas[0]; })[0];
      if (g) { g.classList.add('falta'); g.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      return;
    }
    var ops = {}, k;
    for (k in atual.ops) if (atual.ops[k].length) ops[k] = atual.ops[k].slice();
    poe({ id: atual.it.id, v: atual.v, ops: ops, obs: txt($('#itemObs').value), qtd: atual.qtd });
    var nome = atual.it.nome; fecha(); toast(nome + ' no pedido');
  });

  // ---------- folha do pedido
  function pags() {
    var p = txt(M.cfg.pagamentos).split(';').map(txt).filter(Boolean);
    return p.length ? p : ['Pix', 'Dinheiro', 'Cartão'];
  }
  function salvaCliente() { guarda('pdm_cliente', { modo: cliente.modo, nome: cliente.nome, endereco: cliente.endereco, bairro: cliente.bairro, ref: cliente.ref, pag: cliente.pag }); }
  function campo(k, rotulo, extra, area) {
    var p = { id: 'c_' + k, value: cliente[k] || '', maxLength: 160 }, x;
    if (area) p.rows = 2; else p.type = 'text';
    for (x in (extra || {})) p[x] = extra[x];
    var inp = h(area ? 'textarea' : 'input', p), lb = h('label', { class: 'campo', data: { k: k } }, h('span', { text: rotulo }), inp);
    inp.addEventListener('input', function () { cliente[k] = inp.value; lb.classList.remove('erro'); salvaCliente(); if (k === 'recebido') atualizaTotais(); });
    return lb;
  }
  function seletor(k, opcoes, aoMudar) {
    return h('div', { class: 'seg', data: { k: k } }, opcoes.map(function (o) {
      return h('button', { class: cliente[k] === o[0] ? 'ativa' : '', text: o[1], onclick: function () { cliente[k] = o[0]; salvaCliente(); aoMudar(); } });
    }));
  }
  function formulario() {
    var f = h('div', { id: 'pedForm' });
    var refaz = function () {
      var c = M.cfg; f.textContent = '';
      if (balcao) {
        f.append(campo('quem', 'Cliente ou mesa (opcional)'));
      } else {
        var modos = [['entrega', 'Entrega'], ['retirada', 'Retirar na loja'], ['mesa', 'Comer na loja']].filter(function (m) { return sim(c[m[0]]); });
        if (!modos.length) modos = [['retirada', 'Retirar na loja']];
        if (!modos.some(function (m) { return m[0] === cliente.modo; })) cliente.modo = modos[0][0];
        if (modos.length > 1) f.append(h('div', { class: 'rot', text: 'Como você quer receber?' }), seletor('modo', modos, function () { refaz(); atualizaTotais(); }));
        f.append(campo('nome', 'Seu nome', { autocomplete: 'name' }));
        if (cliente.modo === 'entrega') f.append(campo('endereco', 'Endereço (rua e número)', { autocomplete: 'street-address' }), campo('bairro', 'Bairro'), campo('ref', 'Ponto de referência (opcional)'));
        if (cliente.modo === 'mesa') f.append(campo('mesa', 'Número da mesa', { inputmode: 'numeric' }));
        if (cliente.modo === 'retirada' && c.endereco) f.append(h('p', { class: 'dica', text: 'Retirada em: ' + c.endereco }));
      }
      var lista = pags();
      if (lista.indexOf(cliente.pag) < 0) cliente.pag = '';
      f.append(h('div', { class: 'rot', text: 'Forma de pagamento' }), seletor('pag', lista.map(function (p) { return [p, p]; }), function () { refaz(); atualizaTotais(); }));
      if (/dinheiro/.test(norm(cliente.pag))) f.append(balcao ? campo('recebido', 'Valor recebido', { inputmode: 'decimal', placeholder: 'Ex.: 100' })
                                                              : campo('troco', 'Troco para quanto? (opcional)', { inputmode: 'decimal', placeholder: 'Ex.: 100' }));
      if (!balcao) f.append(campo('obs', 'Observação do pedido (opcional)', null, true));
    };
    refaz(); return f;
  }
  function desenhaLinhas() {
    var box = $('#pedLinhas'); if (!box) return; box.textContent = '';
    carrinho.forEach(function (l, i) {
      var r = resolve(l); if (!r) return;
      var passo = function (d) { return function () { l.qtd += d; if (l.qtd < 1) carrinho.splice(i, 1); salvaCarrinho(); atualizaBarra(); if (carrinho.length) { desenhaLinhas(); atualizaTotais(); } else desenhaPedido(); }; };
      box.append(h('div', { class: 'lin' },
        h('div', { class: 'i' }, h('b', { text: nomePedido(r) }), detalhe(r, l, false).map(function (t) { return h('small', { text: t }); })),
        h('div', { class: 'd' }, h('span', { text: brl(r.total) }),
          h('div', { class: 'passo' }, h('button', { text: '−', 'aria-label': 'Tirar um', onclick: passo(-1) }), h('span', { text: l.qtd }), h('button', { text: '+', 'aria-label': 'Mais um', onclick: passo(1) })))));
    });
  }
  function atualizaTotais() {
    var t = $('#pedTotais'); if (!t) return;
    var c = contas(), linha = function (a, b, cls) { return h('div', { class: cls || '' }, h('span', { text: a }), h('span', { text: b })); };
    t.textContent = '';
    if (!balcao && cliente.modo === 'entrega') t.append(linha('Subtotal', brl(c.sub)), linha('Entrega', c.combinar ? 'a combinar' : brl(c.taxa)));
    t.append(linha('Total', brl(c.total) + (c.combinar ? ' + entrega' : ''), 'total'));
    if (balcao && /dinheiro/.test(norm(cliente.pag)) && num(cliente.recebido) > 0) {
      var troco = num(cliente.recebido) - c.total;
      t.append(linha(troco >= 0 ? 'Troco' : 'Falta', brl(Math.abs(troco)), 'troco'));
    }
  }
  function desenhaPedido() {
    var m = $('#pedMiolo'), pe = $('#pedPe'); m.textContent = ''; pe.textContent = '';
    $('#pedTitulo').textContent = balcao ? 'Pedido do balcão' : 'Seu pedido';
    if (!carrinho.length) {
      m.append(h('p', { class: 'nada', text: 'Seu pedido está vazio.' }));
      pe.append(h('button', { class: 'btn linha', text: 'Ver o cardápio', onclick: function () { fecha(); } })); return;
    }
    m.append(h('div', { id: 'pedLinhas' }),
      h('button', { class: 'limpar', text: 'Esvaziar o pedido', onclick: function () { carrinho = []; salvaCarrinho(); atualizaBarra(); desenhaPedido(); } }),
      formulario(), h('div', { class: 'totais', id: 'pedTotais' }));
    desenhaLinhas(); atualizaTotais();
    if (balcao) { pe.append(h('button', { class: 'btn verde', text: 'Concluir pedido', onclick: concluiBalcao })); return; }
    var aberto = sim(M.cfg.aceitando_pedidos), fone = foneLoja();
    if (!aberto) m.append(h('p', { class: 'dica', text: 'Não estamos recebendo pedidos agora. Volte no nosso horário de atendimento.' }));
    pe.append(h('button', { class: 'btn verde' + (aberto ? '' : ' off'), text: fone ? 'Enviar pedido no WhatsApp' : 'Copiar o pedido', onclick: enviaPedido }));
  }
  function foneLoja() { var f = txt(M.cfg.whatsapp).replace(/\D/g, ''); if (f.length === 10 || f.length === 11) f = '55' + f; return f.length >= 12 ? f : ''; }
  function marcaErro(k) {
    var e = $$('#pedForm [data-k]').filter(function (x) { return x.dataset.k === k; })[0];
    if (e) { e.classList.add('erro'); e.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  }
  function textoPedido() {
    var c = contas(), cfg = M.cfg, L = ['*NOVO PEDIDO* | ' + (cfg.nome || 'Point do Macarrão'), ''];
    carrinho.forEach(function (l) {
      var r = resolve(l); if (!r) return;
      L.push('*' + l.qtd + 'x ' + nomePedido(r) + '*  ' + brl(r.total));
      detalhe(r, l, true).forEach(function (t) { L.push('   ' + t); });
    });
    L.push('');
    if (cliente.modo === 'entrega') L.push('Subtotal: ' + brl(c.sub), 'Entrega: ' + (c.combinar ? 'a combinar' : brl(c.taxa)));
    L.push('*Total: ' + brl(c.total) + (c.combinar ? ' + entrega*' : '*'), '');
    L.push(cliente.modo === 'entrega' ? '*ENTREGA*' : cliente.modo === 'mesa' ? '*COMER NA LOJA* | Mesa ' + txt(cliente.mesa) : '*RETIRAR NA LOJA*');
    L.push('Nome: ' + txt(cliente.nome));
    if (cliente.modo === 'entrega') {
      L.push('Endereço: ' + txt(cliente.endereco) + ' - ' + txt(cliente.bairro));
      if (txt(cliente.ref)) L.push('Referência: ' + txt(cliente.ref));
    }
    var pag = cliente.pag;
    if (/dinheiro/.test(norm(pag)) && num(cliente.troco) > 0) pag += ' (troco para ' + brl(num(cliente.troco)) + ')';
    L.push('Pagamento: ' + pag);
    if (txt(cliente.obs)) L.push('Obs.: ' + txt(cliente.obs));
    return L.join('\n');
  }
  function enviaPedido() {
    var cfg = M.cfg, c = contas();
    if (!sim(cfg.aceitando_pedidos)) return toast('Pedidos fechados no momento');
    if (!txt(cliente.nome)) { marcaErro('nome'); return toast('Diga seu nome'); }
    if (cliente.modo === 'entrega' && !txt(cliente.endereco)) { marcaErro('endereco'); return toast('Falta o endereço'); }
    if (cliente.modo === 'entrega' && !txt(cliente.bairro)) { marcaErro('bairro'); return toast('Falta o bairro'); }
    if (cliente.modo === 'mesa' && !txt(cliente.mesa)) { marcaErro('mesa'); return toast('Qual é a mesa?'); }
    if (!cliente.pag) { marcaErro('pag'); return toast('Escolha a forma de pagamento'); }
    if (cliente.modo === 'entrega' && num(cfg.pedido_minimo) > c.sub) return toast('Pedido mínimo para entrega: ' + brl(num(cfg.pedido_minimo)));
    var texto = textoPedido(), fone = foneLoja();
    if (!fone) return copia(texto, 'Pedido copiado. Cole no WhatsApp da loja.');
    var url = 'https://wa.me/' + fone + '?text=' + encodeURIComponent(texto);
    var w = window.open(url, '_blank');
    if (!w) { location.href = url; return; }
    telaEnviado(url);
  }
  function telaEnviado(url) {
    var m = $('#pedMiolo'), pe = $('#pedPe'), cfg = M.cfg; m.textContent = ''; pe.textContent = '';
    $('#pedTitulo').textContent = 'Quase lá';
    var box = h('div', { class: 'pronto' }, h('div', { class: 'selo', text: '✓' }), h('h4', { text: 'Seu pedido está no WhatsApp' }),
      h('p', { text: 'Abrimos a conversa com a loja com tudo escrito. É só tocar em enviar por lá.' }));
    if (/pix/.test(norm(cliente.pag)) && cfg.pix_chave) box.append(h('div', { class: 'pix' }, 'Chave Pix da loja', h('b', { text: cfg.pix_chave }),
      h('button', { class: 'btn linha', text: 'Copiar a chave', onclick: function () { copia(cfg.pix_chave, 'Chave Pix copiada'); } })));
    box.append(h('div', { class: 'col' },
      h('a', { class: 'btn verde', href: url, target: '_blank', rel: 'noopener', text: 'Abrir o WhatsApp de novo' }),
      h('button', { class: 'btn linha', text: 'Já enviei. Fazer outro pedido', onclick: function () { carrinho = []; salvaCarrinho(); cliente.obs = ''; cliente.troco = ''; atualizaBarra(); fecha(); } })));
    m.append(box);
  }
  $('#barra').addEventListener('click', function () { desenhaPedido(); abre('folhaPedido'); $('#pedMiolo').scrollTop = 0; });

  // ---------- modo balcao: total, troco e vendas do dia (ficam so neste aparelho)
  function hoje(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function vendas() { return le('pdm_vendas', []); }
  function concluiBalcao() {
    if (!cliente.pag) { marcaErro('pag'); return toast('Escolha a forma de pagamento'); }
    var c = contas(), dia = hoje(), todas = vendas(), n = 1;
    todas.forEach(function (v) { if (v.dia === dia && v.n >= n) n = v.n + 1; });
    var limite = hoje(new Date(Date.now() - 90 * 864e5));
    todas = todas.filter(function (v) { return v.dia >= limite; });
    todas.push({ n: n, t: Date.now(), dia: dia, quem: txt(cliente.quem), pag: cliente.pag, total: c.total,
      itens: carrinho.map(function (l) { var r = resolve(l); return r ? { q: l.qtd, nome: nomePedido(r), det: detalhe(r, l, false), total: r.total } : null; }).filter(Boolean) });
    guarda('pdm_vendas', todas);
    carrinho = []; salvaCarrinho(); cliente.quem = ''; cliente.recebido = ''; cliente.pag = '';
    atualizaBarra(); fecha(); toast('Pedido ' + n + ' registrado  ·  ' + brl(c.total));
  }
  var diaVisto = hoje();
  function dataBr(dia) { var p = dia.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function mudaDia(d) { var p = diaVisto.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2] + d); diaVisto = hoje(x); desenhaVendas(); }
  function desenhaVendas() {
    var m = $('#venMiolo'), lista = vendas().filter(function (v) { return v.dia === diaVisto; }), total = 0, porPag = {};
    lista.forEach(function (v) { total += v.total; porPag[v.pag] = (porPag[v.pag] || 0) + v.total; });
    m.textContent = '';
    m.append(h('div', { class: 'dia' }, h('button', { text: '‹', 'aria-label': 'Dia anterior', onclick: function () { mudaDia(-1); } }),
      h('b', { text: (diaVisto === hoje() ? 'Hoje, ' : '') + dataBr(diaVisto) }),
      h('button', { text: '›', 'aria-label': 'Dia seguinte', disabled: diaVisto >= hoje(), onclick: function () { mudaDia(1); } })));
    var res = h('div', { class: 'resumo' }, h('div', null, h('small', { text: 'Pedidos' }), h('b', { text: String(lista.length) })), h('div', null, h('small', { text: 'Total vendido' }), h('b', { text: brl(total) })));
    Object.keys(porPag).forEach(function (p) { res.append(h('div', null, h('small', { text: p }), h('b', { text: brl(porPag[p]) }))); });
    m.append(res);
    if (!lista.length) m.append(h('p', { class: 'nada', text: 'Nenhum pedido registrado neste dia.' }));
    lista.slice().reverse().forEach(function (v) {
      var hora = new Date(v.t), hm = ('0' + hora.getHours()).slice(-2) + ':' + ('0' + hora.getMinutes()).slice(-2);
      var apagar = h('button', { class: 'apagar', text: 'Apagar este pedido', onclick: function () {
        if (apagar.dataset.certo !== '1') { apagar.dataset.certo = '1'; apagar.textContent = 'Toque de novo para apagar'; return; }
        guarda('pdm_vendas', vendas().filter(function (x) { return !(x.t === v.t && x.n === v.n); })); desenhaVendas();
      } });
      m.append(h('details', { class: 'venda' },
        h('summary', null, h('span', { text: 'Nº ' + v.n + '  ·  ' + hm + (v.quem ? '  ·  ' + v.quem : '') }), h('b', { text: brl(v.total) })),
        h('div', { class: 'det' }, v.itens.map(function (i) { return h('p', { text: i.q + 'x ' + i.nome + (i.det.length ? ' (' + i.det.join('; ') + ')' : '') + '  ' + brl(i.total) }); }),
          h('p', { text: 'Pagamento: ' + v.pag }), apagar)));
    });
    if (lista.length) m.append(h('div', { class: 'col' }, h('button', { class: 'btn linha', text: 'Copiar o resumo do dia', onclick: function () {
      var L = ['Vendas do balcão em ' + dataBr(diaVisto), 'Pedidos: ' + lista.length, 'Total: ' + brl(total)];
      Object.keys(porPag).forEach(function (p) { L.push(p + ': ' + brl(porPag[p])); });
      copia(L.join('\n'), 'Resumo copiado');
    } })));
    m.append(h('p', { class: 'dica', text: 'As vendas ficam guardadas só neste aparelho, por 90 dias.' }));
  }
  function ligaBalcao(on) {
    balcao = on; guarda('pdm_balcao', on); cabecalho(); atualizaBarra();
    toast(on ? 'Modo balcão ligado neste aparelho' : 'Modo balcão desligado');
  }
  $('#btBalcao').addEventListener('click', function () { ligaBalcao(true); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  $('#btSairBalcao').addEventListener('click', function () { ligaBalcao(false); });
  $('#btVendas').addEventListener('click', function () { diaVisto = hoje(); desenhaVendas(); abre('folhaVendas'); });

  // ---------- inicio
  $('#busca').addEventListener('input', filtra);
  var guardado = le('pdm_dados', null);
  aplica(guardado && guardado.cardapio && guardado.cardapio.length ? guardado : (window.PDM_PADRAO || { cardapio: [], opcoes: [], config: {} }));
  atualiza();
  setInterval(function () { if (!document.hidden) atualiza(); }, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - ultimaLeitura > 60000) atualiza(); });
})();
