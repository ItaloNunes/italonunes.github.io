{ // TELA. Só mostra dados e chama as Regras. Nenhuma conta de estoque é feita aqui.
const R = Regras, $ = s => document.querySelector(s), tela = $('#tela'), caixa = $('#caixa'), CHAVE = 'demo-estoque-v1';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const brl = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const cent = t => { t = String(t).replace(/[^\d,.]/g, ''); if (!t) return NaN; if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ''); return Math.round(Number(t) * 100) };
const val = c => (c / 100).toFixed(2).replace('.', ','), pct = n => n.toFixed(1).replace('.', ',') + '%', un = n => `${n} un.`;
const dt = d => new Date(d).toLocaleDateString('pt-BR'), dh = d => dt(d) + ' ' + new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const dia = (n = 0) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - n); return +d }, p2 = n => String(n).padStart(2, '0');
const campo = d => { d = new Date(d); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}` };
const STATUS = { disponivel: 'Disponível', reservado: 'Reservado', vendido: 'Vendido' }, TIPO = { entrada: 'Entrada', saida: 'Saída', ajuste: 'Ajuste', venda: 'Venda' };
const ic = { inicio: '<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>', produtos: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>', venda: '<path d="M3 5h3l2 10h10l2-7H7"/><circle cx="9" cy="19" r="1.300"/><circle cx="17" cy="19" r="1.300"/>', movimentacoes: '<path d="M7 20V5M3 9l4-4 4 4M17 4v15M13 15l4 4 4-4"/>', relatorio: '<path d="M4 20h16M7 16v-4M12 16V6M17 16v-7"/>',
  celular: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>', pelicula: '<rect x="5" y="5" width="10" height="16" rx="1.500"/><path d="M9 5V3h10v16h-4"/>', capa: '<rect x="6" y="3" width="12" height="18" rx="3"/><rect x="8.500" y="5.500" width="4" height="5" rx="1"/>', carregador: '<rect x="7" y="8" width="10" height="9" rx="2"/><path d="M10 8V4M14 8V4M12 17v4"/>', cabo: '<path d="M8 3v5M4 3h8v4a4 4 0 0 1-8 0M8 11v5a4 4 0 0 0 8 0v-4M14 5h4v7h-4z"/>', bateria: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M12.500 8l-3 5h5l-3 5"/>', fone: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.500"/><rect x="17" y="14" width="4" height="6" rx="1.500"/>', som: '<rect x="3" y="7" width="18" height="11" rx="4"/><circle cx="8.500" cy="12.500" r="2.500"/><circle cx="15.500" cy="12.500" r="2.500"/>', relogio: '<rect x="7" y="7" width="10" height="10" rx="2.500"/><path d="M9 7l.7-4h4.600l.7 4M9 17l.7 4h4.600l.7-4"/>', suporte: '<rect x="8" y="3" width="8" height="12" rx="1.500"/><path d="M12 15v4M7 21h10M5 7v5h3M19 7v5h-3"/>', cartao: '<path d="M6 3h8l4 4v14H6zM9 6v3M12 6v3"/>', caixa: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>' };
const svg = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ic[n] || ic.caixa}</svg>`;
const foto = (p, x = '') => /^data:image\//.test(p.foto) ? `<img class="ft ${x}" src="${esc(p.foto)}" alt="">` : `<span class="ft ${x}">${svg((p.foto || '').slice(2))}</span>`;

// ---- armazenamento: um único registro no navegador
let db, avisoT;
const vazio = () => ({ itens: [], descTipo: 'R$', desc: '', forma: '', parcelas: 3, cliente: '' });
const gravar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(db)); return true } catch { return false } };
const carregar = () => { try { db = JSON.parse(localStorage.getItem(CHAVE)) } catch {} if (!db || db.v !== 1 || (!db.mexido && db.semente < dia())) { db = Dados.criar(); db.carrinho = vazio(); gravar() } };
const avisar = t => { $('#aviso').textContent = t; clearTimeout(avisoT); avisoT = setTimeout(() => $('#aviso').textContent = '', 3000) };
// aplica uma regra: grava só se deu certo
const aplicar = (regra, dados) => { const x = regra(db, dados); db = x.db; if (!gravar()) avisar('Não foi possível salvar neste navegador.'); return x.r };

const ui = { busca: '', cat: '', mb: '', mt: '', vb: '', rev: false, per: '30', ini: campo(dia(29)), fim: campo(dia()), limite: 40, feita: null };
const sem = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const achar = (b, cat) => { const t = sem(b.trim()), n = t.replace(/\D/g, ''); return db.produtos.filter(p => (!cat || p.cat === cat) && (!t || sem(p.nome + ' ' + p.cat).includes(t) || (n.length > 3 && db.aparelhos.some(a => a.prod === p.id && !a.baixa && a.imei.includes(n))))).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')) };
const cats = () => [...new Set(db.produtos.map(p => p.cat))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
const opc = (l, s) => l.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(s) ? 'selected' : ''}>${esc(t)}</option>`).join('');
const linhaMov = (m, comNome) => { const a = m.ap && db.aparelhos.find(a => a.id === m.ap); return `<li class="it"><span class="g"><strong>${comNome ? esc(R.produto(db, m.prod).nome) : TIPO[m.tipo]}</strong><small>${comNome && m.tipo !== 'venda' ? TIPO[m.tipo] + ', ' : ''}${esc(m.motivo)}</small>${a ? `<small>IMEI ${a.imei}</small>` : ''}</span><span class="d"><strong>${m.q > 0 ? '+' : ''}${m.q}</strong><small>${dh(m.data)}</small></span></li>` };
const recentes = l => l.sort((a, b) => b.data - a.data || b.id - a.id);
const mais = n => n > ui.limite ? `<button class="bt w" data-a="mais">Mostrar mais</button>` : '';
const nada = t => `<p class="mute">${t}</p>`;

const listas = {
  produtos: () => { const l = achar(ui.busca, ui.cat); return l.length ? `<ul class="li">${l.map(p => `<li><a class="it" href="#produto-${p.id}">${foto(p)}<span class="g"><strong>${esc(p.nome)}</strong><small>${esc(p.cat)}</small></span><span class="d"><strong>${brl(p.preco)}</strong><small>${un(R.estoque(db, p.id))}</small></span></a></li>`).join('')}</ul>` : nada('Nenhum produto encontrado.') },
  movs: () => { const t = sem(ui.mb.trim()), l = recentes(db.movs.filter(m => (!ui.mt || m.tipo === ui.mt) && (!t || sem(R.produto(db, m.prod).nome).includes(t)))); return l.length ? `<ul class="li">${l.slice(0, ui.limite).map(m => linhaMov(m, 1)).join('')}</ul>${mais(l.length)}` : nada('Nenhuma movimentação encontrada.') },
  venda: () => { const l = achar(ui.vb); return l.length ? `<ul class="li">${l.map(p => { const n = R.disponivel(db, p.id) - db.carrinho.itens.reduce((t, i) => t + (i.prod === p.id ? i.q : 0), 0); return `<li><button class="it" data-a="add" data-id="${p.id}" ${n > 0 ? '' : 'disabled'}>${foto(p)}<span class="g"><strong>${esc(p.nome)}</strong><small>${n} para vender</small></span><span class="d"><strong>${brl(p.preco)}</strong></span></button></li>` }).join('')}</ul>` : nada('Nenhum produto encontrado.') }
};

const telas = {
  inicio() {
    const h = R.relatorio(db, dia(), Date.now()), l = R.acabando(db);
    return `<h1>Início</h1><div class="nums"><div class="n"><div><span class="mute">Vendas de hoje</span><b id="n-hoje">${brl(h.faturado)}</b><small>${h.vendas.length} ${h.vendas.length === 1 ? 'venda' : 'vendas'}</small></div><div><span class="mute">Valor em estoque</span><b id="n-est">${brl(R.valorEstoque(db))}</b><small>A preço de custo</small></div></div></div>
    <a class="bt p" href="#venda">Nova venda</a>
    <div class="duas"><section><h2>Produtos acabando</h2>${l.length ? `<ul class="li">${l.map(p => `<li><a class="it" href="#produto-${p.id}">${foto(p)}<span class="g"><strong>${esc(p.nome)}</strong><small>Mínimo ${p.min}</small></span><span class="d"><strong>${un(R.estoque(db, p.id))}</strong></span></a></li>`).join('')}</ul>` : nada('Todos os produtos estão acima do mínimo.')}</section>
    <section><h2>Últimas vendas</h2><ul class="li">${recentes([...db.vendas]).slice(0, 5).map(v => `<li><button class="it" data-a="verVenda" data-id="${v.id}"><span class="g"><strong>Venda ${v.num}</strong><small>${v.forma}, ${dh(v.data)}</small></span><span class="d"><strong>${brl(v.total)}</strong></span></button></li>`).join('')}</ul></section></div>`;
  },
  produtos: () => `<div class="top"><h1>Produtos</h1><button class="bt p" data-a="formProduto">Cadastrar</button></div><div class="fil"><input class="c" id="busca" type="search" placeholder="Nome ou IMEI" aria-label="Buscar produto" value="${esc(ui.busca)}" data-lista="produtos" data-k="busca"><select class="c" id="cat" aria-label="Categoria" data-lista="produtos" data-k="cat">${opc([['', 'Todas as categorias'], ...cats().map(c => [c, c])], ui.cat)}</select></div><div id="lista">${listas.produtos()}</div>`,
  produto(id) {
    const p = db.produtos.find(p => p.id === id); if (!p) return telas.produtos();
    const e = R.estoque(db, id), ord = { disponivel: 0, reservado: 1, vendido: 2 }, ap = R.aparelhos(db, id).sort((a, b) => ord[a.status] - ord[b.status] || b.id - a.id), l = recentes(db.movs.filter(m => m.prod === id));
    const la = a => `<li class="it"><span class="g"><strong>${a.imei}</strong><small>${STATUS[a.status]}</small></span>${a.status === 'vendido' ? '' : `<button class="bt m" data-a="reservar" data-id="${a.id}">${a.status === 'reservado' ? 'Liberar' : 'Reservar'}</button>`}</li>`;
    const viv = ap.filter(a => a.status !== 'vendido'), ven = ap.filter(a => a.status === 'vendido');
    return `<a class="link" href="#produtos">Voltar para produtos</a><div class="it" style="padding:0">${foto(p, 'x')}<div class="g"><h1>${esc(p.nome)}</h1><span class="mute">${esc(p.cat)}</span></div></div>
    <dl><div><dt>Preço</dt><dd>${brl(p.preco)}</dd></div><div><dt>Custo</dt><dd>${brl(p.custo)}</dd></div><div><dt>Margem</dt><dd>${pct(R.margem(p.custo, p.preco))}</dd></div><div><dt>Em estoque</dt><dd id="n-qtd">${un(e)}</dd></div><div><dt>Estoque mínimo</dt><dd>${un(p.min)}</dd></div>${p.serial ? `<div><dt>Para vender</dt><dd>${un(R.disponivel(db, id))}</dd></div>` : ''}</dl>
    <div class="duo"><button class="bt" data-a="formProduto" data-id="${id}">Editar</button><button class="bt p" data-a="formMov" data-id="${id}">Movimentar</button></div>
    ${p.serial ? `<section><h2>Aparelhos</h2>${viv.length ? `<ul class="li">${viv.map(la).join('')}</ul>` : nada('Nenhum aparelho em estoque.')}${ven.length ? `<details><summary>Ver vendidos (${ven.length})</summary><ul class="li">${ven.map(la).join('')}</ul></details>` : ''}</section>` : ''}
    <section><h2>Histórico</h2>${l.length ? `<ul class="li">${l.slice(0, ui.limite).map(m => linhaMov(m)).join('')}</ul>${mais(l.length)}` : nada('Nenhuma movimentação.')}</section>`;
  },
  movimentacoes: () => `<div class="top"><h1>Movimentações</h1><button class="bt p" data-a="formMov">Registrar</button></div><div class="fil"><input class="c" id="mb" type="search" placeholder="Nome do produto" aria-label="Buscar por produto" value="${esc(ui.mb)}" data-lista="movs" data-k="mb"><select class="c" id="mt" aria-label="Tipo" data-lista="movs" data-k="mt">${opc([['', 'Todos os tipos'], ...Object.entries(TIPO)], ui.mt)}</select></div><div id="lista">${listas.movs()}</div>`,
  venda() {
    if (ui.feita) { const v = ui.feita; return `<h1>Venda ${v.num} concluída</h1>${resumoVenda(v)}<button class="bt p" data-a="novaVenda">Nova venda</button>` }
    const c = db.carrinho, q = c.itens.reduce((t, i) => t + i.q, 0), x = R.calcular(db, c.itens, c.descTipo, desc());
    return `<div class="vend ${ui.rev ? 'rev' : ''} ${q ? 'temcarr' : ''}"><section class="cat"><h1>Nova venda</h1><input id="vb" type="search" placeholder="Nome ou IMEI" aria-label="Buscar produto para vender" value="${esc(ui.vb)}" data-lista="venda" data-k="vb"><div id="lista">${listas.venda()}</div></section>
    <section class="carr card"><button class="link volta" data-a="voltar">Adicionar mais produtos</button><h2 class="cab">Carrinho</h2>${c.itens.length ? `<ul class="li">${c.itens.map((i, n) => { const p = R.produto(db, i.prod), a = i.ap && db.aparelhos.find(a => a.id === i.ap); return `<li class="it"><span class="g"><strong>${esc(p.nome)}</strong><small>${a ? 'IMEI ' + a.imei : brl(p.preco)}</small><small>${brl(p.preco * i.q)}</small></span>${a ? `<button class="bt m" data-a="tirar" data-n="${n}">Remover</button>` : `<span class="qt"><button data-a="menos" data-n="${n}" aria-label="Diminuir ${esc(p.nome)}">-</button><output>${i.q}</output><button data-a="maisUm" data-n="${n}" aria-label="Aumentar ${esc(p.nome)}" ${i.q >= R.disponivel(db, p.id) ? 'disabled' : ''}>+</button></span>`}</li>` }).join('')}</ul>
    <div class="duo"><label>Desconto<input id="desc" inputmode="decimal" placeholder="0" value="${esc(c.desc)}"></label><div class="seg" role="group" aria-label="Tipo de desconto">${['R$', '%'].map(t => `<button data-a="descTipo" data-v="${t}" aria-pressed="${c.descTipo === t}">${t}</button>`).join('')}</div></div>
    <section><h2>Pagamento</h2><div class="seg q" role="group" aria-label="Forma de pagamento">${R.FORMAS.map(f => `<button data-a="forma" data-v="${f}" aria-pressed="${c.forma === f}">${f}</button>`).join('')}</div></section>
    ${c.forma === 'Crediário' ? `<label>Cliente<input id="cliente" list="clientes" value="${esc(c.cliente)}" autocomplete="off"></label><datalist id="clientes">${Dados.CLIENTES.map(n => `<option>${n}</option>`).join('')}</datalist><label>Parcelas<select id="parcelas">${opc([...Array(12)].map((_, i) => [i + 1, i + 1 + 'x']), c.parcelas)}</select></label>` : ''}
    <div class="tot" id="tot">${totais(x)}</div><p class="err" id="erro" role="alert"></p><button class="bt p w" data-a="finalizar">Finalizar venda</button>` : nada('Escolha os produtos para começar.')}</section></div>
    ${q && !ui.rev ? `<div class="barra"><button class="bt p w" data-a="revisar"><span>Revisar ${q} ${q === 1 ? 'item' : 'itens'}</span><span>${brl(x.subtotal)}</span></button></div>` : ''}`;
  },
  relatorio() {
    const [a, b] = periodo(), r = R.relatorio(db, a, b), par = R.parados(db), top = r.itens.slice(0, 10), mx = top[0]?.q || 1;
    const n = Math.max(1, Math.min(366, Math.round((new Date(b).setHours(0, 0, 0, 0) - a) / 864e5) + 1)), ds = Array(n).fill(0); r.vendas.forEach(v => { ds[Math.round((new Date(v.data).setHours(0, 0, 0, 0) - a) / 864e5)] += v.total }); const md = Math.max(...ds, 1);
    return `<h1>Relatório</h1><div class="fil"><select class="c" id="per" aria-label="Período">${opc([['0', 'Hoje'], ['7', 'Últimos 7 dias'], ['30', 'Últimos 30 dias'], ['60', 'Últimos 60 dias'], ['x', 'Escolher datas']], ui.per)}</select>${ui.per === 'x' ? `<label>De<input type="date" id="ini" value="${ui.ini}" max="${campo(dia())}"></label><label>Até<input type="date" id="fim" value="${ui.fim}" max="${campo(dia())}"></label>` : ''}</div>
    <div class="nums"><div class="n"><div><span class="mute">Faturamento</span><b id="n-fat">${brl(r.faturado)}</b></div><div><span class="mute">Lucro</span><b id="n-luc">${brl(r.lucro)}</b></div><div><span class="mute">Vendas</span><b id="n-ven">${r.vendas.length}</b></div><div><span class="mute">Unidades</span><b>${r.unidades}</b></div></div></div><small>Lucro é o valor vendido, já com desconto, menos o custo dos produtos.</small>
    ${n > 1 && r.vendas.length ? `<section><h2>Faturamento por dia</h2><div class="graf" role="img" aria-label="Maior dia: ${brl(md)}" style="gap:${n > 40 ? 1 : 3}px">${ds.map((v, i) => `<i class="${v === md ? 'h' : ''}" style="height:${v / md * 100}%" title="${dt(new Date(a).setDate(new Date(a).getDate() + i))}: ${brl(v)}"></i>`).join('')}</div><small class="eixo"><span>${dt(a)}</span><span>${dt(b)}</span></small></section>` : ''}
    <div class="duas"><section><h2>Mais vendidos</h2>${top.length ? `<ul class="li">${top.map(i => `<li><a class="it" href="#produto-${i.prod}"><span class="g"><strong>${esc(R.produto(db, i.prod).nome)}</strong><small>${brl(i.faturado)}, lucro de ${brl(i.lucro)}</small><span class="tr"><i style="width:${i.q / mx * 100}%"></i></span></span><span class="d"><strong>${un(i.q)}</strong></span></a></li>`).join('')}</ul>` : nada('Nenhuma venda no período.')}</section>
    <section><h2>Produtos parados</h2><small>Com estoque e sem venda há 30 dias ou mais, a contar de hoje.</small>${par.length ? `<ul class="li">${par.map(x => `<li><a class="it" href="#produto-${x.p.id}">${foto(x.p)}<span class="g"><strong>${esc(x.p.nome)}</strong><small>${x.vendeu ? 'Última venda' : 'Cadastrado'} há ${x.dias} dias</small></span><span class="d"><strong>${brl(x.q * x.p.custo)}</strong><small>${un(x.q)}</small></span></a></li>`).join('')}</ul>` : nada('Nenhum produto parado.')}</section></div>`;
  }
};
const desc = () => { const c = db.carrinho; if (!c.desc.trim()) return 0; return c.descTipo === '%' ? cent(c.desc) / 100 : cent(c.desc) };
const totais = x => `<div><span>Subtotal</span><span>${brl(x.subtotal)}</span></div>${x.desconto > 0 ? `<div><span>Desconto</span><span>-${brl(x.desconto)}</span></div>` : ''}<div class="f"><span>Total</span><span id="n-total">${brl(Math.max(0, x.total))}</span></div>`;
const resumoVenda = v => `<ul class="li">${v.itens.map(i => `<li class="it"><span class="g"><strong>${esc(i.nome)}</strong><small>${i.imei ? 'IMEI ' + i.imei : i.q + ' x ' + brl(i.preco)}</small></span><span class="d"><strong>${brl(i.preco * i.q)}</strong></span></li>`).join('')}</ul><div class="tot">${totais(v)}</div><p>${v.forma}${v.forma === 'Crediário' ? `, ${v.parcelas}x, ${esc(v.cliente)}` : ''}<br><small>${dh(v.data)}</small></p>`;
const periodo = () => { if (ui.per === 'x') { const l = s => { const [a, m, d] = s.split('-').map(Number); return +new Date(a, m - 1, d) }; const a = l(ui.ini), f = new Date(l(ui.fim)); f.setHours(23, 59, 59, 999); return [a, +f] } return [dia(Math.max(0, ui.per - 1)), Date.now()] };

const rota = () => { const h = location.hash.slice(1), m = h.match(/^produto-(\d+)$/); return m ? ['produto', +m[1]] : [telas[h] && h !== 'produto' ? h : 'inicio'] };
const MENU = [['inicio', 'Início'], ['produtos', 'Produtos'], ['venda', 'Vender'], ['movimentacoes', 'Movimentos'], ['relatorio', 'Relatório']];
const mostrar = () => { const [t, a] = rota(); tela.innerHTML = telas[t](a); $('#menu').innerHTML = MENU.map(([h, n]) => `<a href="#${h}" ${h === t || (t === 'produto' && h === 'produtos') ? 'aria-current="page"' : ''}>${svg(h)}<span>${n}</span></a>`).join('') };
const abrir = h => { caixa.innerHTML = `<form novalidate>${h}</form>`; if (!caixa.open) caixa.showModal(); caixa.scrollTop = 0 };
const fechar = () => { caixa.close(); caixa.innerHTML = '' };
const pe = (ok, a) => `<p class="err" id="ferro" role="alert"></p><div class="duo"><button type="button" class="bt" data-a="fechar">Cancelar</button><button class="bt p">${ok}</button></div>`;
let enviar = null, fotoNova = '';

const formProduto = id => {
  const p = id ? R.produto(db, id) : { nome: '', cat: '', foto: '', min: 1 }; fotoNova = p.foto;
  abrir(`<h2 id="ctitulo">${id ? 'Editar produto' : 'Cadastrar produto'}</h2><div class="it" style="padding:0"><span id="pfoto">${foto(p, 'x')}</span><label class="bt m arq">Escolher foto<input type="file" id="ffoto" accept="image/*"></label></div>
  <label>Nome<input id="fnome" value="${esc(p.nome)}" autocomplete="off"></label><label>Categoria<input id="fcat" list="lcat" value="${esc(p.cat)}" autocomplete="off"></label><datalist id="lcat">${cats().map(c => `<option>${esc(c)}</option>`).join('')}</datalist>
  <div class="duo"><label>Custo (R$)<input id="fcusto" inputmode="decimal" value="${id ? val(p.custo) : ''}"></label><label>Preço (R$)<input id="fpreco" inputmode="decimal" value="${id ? val(p.preco) : ''}"></label></div><p>Margem: <strong id="fmargem"></strong></p>
  ${id ? '' : '<label class="chk"><input type="checkbox" id="fserial">Celular, controlar por IMEI</label>'}
  <div class="duo"><label id="lqtd" ${p.serial ? 'hidden' : ''}>Quantidade<input id="fqtd" inputmode="numeric" value="${id ? R.estoque(db, id) : 0}"></label><label>Estoque mínimo<input id="fmin" inputmode="numeric" value="${p.min}"></label></div>
  ${id ? (p.serial ? '<small>A quantidade vem dos aparelhos. Para mudar, use Movimentar.</small>' : '') : `<label id="limei" hidden>IMEIs, um por linha<textarea id="fimeis" inputmode="numeric"></textarea><button type="button" class="link" data-a="imeiDemo">Preencher com IMEI fictício</button></label>`}${pe('Salvar')}`);
  const mg = () => { const a = cent($('#fcusto').value), b = cent($('#fpreco').value); $('#fmargem').textContent = a >= 0 && b > 0 ? pct(R.margem(a, b)) : 'informe custo e preço' }; mg(); $('#fcusto').oninput = $('#fpreco').oninput = mg;
  if (!id) $('#fserial').onchange = e => { $('#lqtd').hidden = e.target.checked; $('#limei').hidden = !e.target.checked };
  $('#ffoto').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { fotoNova = await reduzir(f); $('#pfoto').innerHTML = foto({ foto: fotoNova }, 'x'); $('#ferro').textContent = '' } catch { $('#ferro').textContent = 'Não foi possível ler essa imagem.' } };
  enviar = () => { const r = aplicar(R.salvarProduto, { id, nome: $('#fnome').value, cat: $('#fcat').value, custo: cent($('#fcusto').value), preco: cent($('#fpreco').value), qtd: $('#fqtd').value.trim(), min: $('#fmin').value.trim(), foto: fotoNova, serial: $('#fserial')?.checked, imeis: $('#fimeis')?.value }); fechar(); location.hash = 'produto-' + r; mostrar(); avisar('Produto salvo') };
};
// a foto é reduzida antes de guardar, para caber no navegador
const reduzir = f => new Promise((ok, no) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { const k = Math.min(1, 360 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, i.width * k); c.height = Math.max(1, i.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .8)) }; i.onerror = no; i.src = u });

const formMov = pid => {
  let tipo = 'entrada', tocou = false; const ord = achar(''), pad = { entrada: 'Compra de fornecedor', saida: 'Avaria', ajuste: 'Contagem de estoque' };
  abrir(`<h2 id="ctitulo">Registrar movimentação</h2><label>Produto<select id="mprod">${opc([['', 'Escolha o produto'], ...ord.map(p => [p.id, p.nome])], pid || '')}</select></label><div class="seg" id="mtipo" role="group" aria-label="Tipo">${['entrada', 'saida', 'ajuste'].map(t => `<button type="button" data-t="${t}">${TIPO[t]}</button>`).join('')}</div><div id="mcampos"></div><label>Motivo<input id="mmot" autocomplete="off"></label><label>Data<input type="datetime-local" id="mdata"></label>${pe('Registrar')}`);
  const agora = new Date(); $('#mdata').value = `${campo(agora)}T${p2(agora.getHours())}:${p2(agora.getMinutes())}`; $('#mdata').oninput = () => tocou = true;
  const pinta = () => {
    const p = db.produtos.find(p => p.id === +$('#mprod').value); if (p?.serial && tipo === 'ajuste') tipo = 'entrada';
    caixa.querySelectorAll('#mtipo button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.t === tipo); b.hidden = !!p?.serial && b.dataset.t === 'ajuste' });
    $('#mmot').value = pad[tipo];
    $('#mcampos').innerHTML = p?.serial ? (tipo === 'entrada' ? '<label>IMEIs, um por linha<textarea id="fimeis" inputmode="numeric"></textarea></label><button type="button" class="link" data-a="imeiDemo">Preencher com IMEI fictício</button>' : `<label>Aparelho<select id="map">${opc([['', 'Escolha o IMEI'], ...R.aparelhos(db, p.id).filter(a => a.status === 'disponivel').map(a => [a.id, a.imei])], '')}</select></label>`)
      : `<label>${tipo === 'ajuste' ? 'Quantidade contada' : 'Quantidade'}<input id="mq" inputmode="numeric"></label>${p ? `<small>Em estoque: ${un(R.estoque(db, p.id))}</small>` : ''}`;
  };
  $('#mprod').onchange = pinta; $('#mtipo').onclick = e => { if (e.target.dataset.t) { tipo = e.target.dataset.t; $('#ferro').textContent = ''; pinta() } }; pinta();
  enviar = () => { const v = $('#mprod').value; if (!v) throw new Error('Escolha o produto.'); const data = tocou ? +new Date($('#mdata').value) : undefined; if (tocou && !data) throw new Error('Informe a data.'); aplicar(R.movimentar, { prod: +v, tipo, q: $('#mq')?.value.trim(), imeis: $('#fimeis')?.value, ap: +$('#map')?.value, motivo: $('#mmot').value, data }); ajustarCarrinho(); fechar(); mostrar(); avisar('Movimentação registrada') };
};
// se o estoque mudou, o carrinho não pode guardar mais do que existe
const ajustarCarrinho = () => { const c = db.carrinho; c.itens = c.itens.filter(i => i.ap ? db.aparelhos.some(a => a.id === i.ap && a.status === 'disponivel' && !a.baixa) : (i.q = Math.min(i.q, R.disponivel(db, i.prod))) > 0); gravar() };

const acoes = {
  restaurar: () => { abrir(`<h2 id="ctitulo">Restaurar dados da demo?</h2><p>O que você cadastrou e vendeu aqui será apagado e os dados iniciais voltam.</p>${pe('Restaurar')}`); enviar = () => { db = Dados.criar(); db.carrinho = vazio(); gravar(); Object.assign(ui, { busca: '', cat: '', mb: '', mt: '', vb: '', rev: false, feita: null, per: '30' }); fechar(); location.hash = 'inicio'; mostrar(); avisar('Dados restaurados') } },
  fechar, formProduto: b => formProduto(+b.dataset.id || 0), formMov: b => formMov(+b.dataset.id || 0),
  mais: () => { ui.limite += 40; const y = scrollY; mostrar(); scrollTo(0, y) },
  imeiDemo: () => { const t = $('#fimeis'), tmp = { aparelhos: [...db.aparelhos, ...t.value.split('\n').map(i => ({ imei: i.trim() }))] }; t.value = (t.value.trim() + '\n' + R.imeiDemo(tmp)).trim() },
  reservar: b => { aplicar(R.reservar, { ap: +b.dataset.id }); ajustarCarrinho(); const y = scrollY; mostrar(); scrollTo(0, y) },
  verVenda: b => { const v = db.vendas.find(v => v.id === +b.dataset.id); abrir(`<h2 id="ctitulo">Venda ${v.num}</h2>${resumoVenda(v)}<button type="button" class="bt" data-a="fechar">Fechar</button>`); enviar = fechar },
  add: b => { const p = R.produto(db, +b.dataset.id), c = db.carrinho; if (!p.serial) { const i = c.itens.find(i => i.prod === p.id); if (i) { if (i.q < R.disponivel(db, p.id)) i.q++ } else c.itens.push({ prod: p.id, q: 1 }); return refaz() }
    const n = ui.vb.replace(/\D/g, ''), l = R.aparelhos(db, p.id).filter(a => a.status === 'disponivel' && !c.itens.some(i => i.ap === a.id)).sort((a, b) => (n.length > 3 ? b.imei.includes(n) - a.imei.includes(n) : 0));
    abrir(`<h2 id="ctitulo">${esc(p.nome)}</h2><p>Escolha o aparelho pelo IMEI.</p><ul class="li">${l.map(a => `<li><button type="button" class="it" data-a="addAp" data-id="${a.id}"><strong class="g">${a.imei}</strong></button></li>`).join('')}</ul><button type="button" class="bt" data-a="fechar">Cancelar</button>`); enviar = () => {} },
  addAp: b => { const a = db.aparelhos.find(a => a.id === +b.dataset.id); db.carrinho.itens.push({ prod: a.prod, q: 1, ap: a.id }); fechar(); refaz() },
  menos: b => { const i = db.carrinho.itens, n = +b.dataset.n; if (--i[n].q < 1) i.splice(n, 1); refaz() }, maisUm: b => { const i = db.carrinho.itens[+b.dataset.n]; if (i.q < R.disponivel(db, i.prod)) i.q++; refaz() }, tirar: b => { db.carrinho.itens.splice(+b.dataset.n, 1); refaz() },
  descTipo: b => { db.carrinho.descTipo = b.dataset.v; refaz() }, forma: b => { db.carrinho.forma = b.dataset.v; refaz() },
  revisar: () => { ui.rev = true; mostrar(); scrollTo(0, 0) }, voltar: () => { ui.rev = false; mostrar() }, novaVenda: () => { ui.feita = null; mostrar() },
  finalizar: () => { try { const c = db.carrinho; ui.feita = aplicar(R.vender, { ...c, desc: desc() }); db.carrinho = vazio(); gravar(); ui.rev = false; ui.vb = ''; mostrar(); scrollTo(0, 0) } catch (e) { $('#erro').textContent = e.message } }
};
const refaz = () => { if (!db.carrinho.itens.length) ui.rev = false; db.mexido = true; gravar(); const y = scrollY; mostrar(); scrollTo(0, y) };

document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { if (b.closest('label')) e.preventDefault(); acoes[b.dataset.a]?.(b) } });
caixa.addEventListener('submit', e => { e.preventDefault(); try { enviar?.() } catch (x) { const f = $('#ferro'); if (f) { f.textContent = x.message; f.scrollIntoView({ block: 'nearest' }) } } });
tela.addEventListener('input', e => { const t = e.target, c = db.carrinho; if (t.dataset.k) { ui[t.dataset.k] = t.value; ui.limite = 40; $('#lista').innerHTML = listas[t.dataset.lista]() } else if (t.id === 'desc') { c.desc = t.value; gravar(); const d = desc(); $('#tot').innerHTML = totais(R.calcular(db, c.itens, c.descTipo, Number.isFinite(d) ? d : 0)); $('#erro').textContent = '' } else if (t.id === 'cliente') { c.cliente = t.value; gravar(); $('#erro').textContent = '' } });
tela.addEventListener('change', e => { const t = e.target; if (t.id === 'per') { ui.per = t.value; mostrar() } else if ((t.id === 'ini' || t.id === 'fim') && t.value) { ui[t.id] = t.value; if (ui.ini > ui.fim) ui[t.id === 'ini' ? 'fim' : 'ini'] = t.value; mostrar() } else if (t.id === 'parcelas') { db.carrinho.parcelas = +t.value; gravar() } });
addEventListener('hashchange', () => { ui.limite = 40; ui.feita = null; ui.rev = false; if (caixa.open) fechar(); mostrar(); scrollTo(0, 0) });
addEventListener('storage', e => { if (e.key === CHAVE && !caixa.open) { carregar(); mostrar() } });
carregar(); mostrar();
}
