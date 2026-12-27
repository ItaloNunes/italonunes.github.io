// REGRAS DA SAPATARIA. Não conhece a tela: recebe os dados, devolve dados novos ou lança um erro.
// Dinheiro é inteiro em centavos. O estoque é por grade: modelo + cor + numeração.
const Regras = (() => {
  const erro = m => { throw new Error(m) }, soma = (l, f) => l.reduce((t, x) => t + f(x), 0), DIA = 864e5;
  const FORMAS = ['PIX', 'Cartão', 'Dinheiro', 'Crediário', 'Vale'], PRAZO_TROCA = 30, MAX_PARCELAS = 6;
  const achar = (l, id, nome) => l.find(x => x.id === id) || erro(`${nome} não encontrad${/a$/.test(nome) ? 'a' : 'o'}.`);
  const produto = (db, id) => achar(db.produtos, id, 'Modelo'), cliente = (db, id) => achar(db.clientes, id, 'Cliente'), vendedor = (db, id) => achar(db.vendedores, id, 'Vendedor');
  const inteiro = (v, nome, min = 0) => { const n = Number(v); if (v === '' || v == null || !Number.isInteger(n) || n < min) erro(`${nome}: informe um número inteiro${min ? ' maior que zero' : ', zero ou mais'}.`); return n };
  const inicioDia = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d };
  const maisMeses = (t, n) => { const d = new Date(t), dia = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return inicioDia(d) };
  // divide em centavos sem perder nenhum
  const dividir = (v, n) => { const b = Math.floor(v / n), s = v - b * n; return Array.from({ length: n }, (_, i) => b + (i < s ? 1 : 0)) };

  // ---- ESTOQUE: nunca é gravado, é a soma das movimentações
  const estoque = (db, prod, cor, tam) => soma(db.movs, m => m.prod === prod && (cor == null || m.cor === cor) && (tam == null || m.tam === tam) ? m.q : 0);
  const grade = (db, prod) => { const g = {}, p = produto(db, prod); for (const c of p.cores) { g[c] = {}; for (const t of p.tams) g[c][t] = 0 } for (const m of db.movs) if (m.prod === prod) g[m.cor][m.tam] += m.q; return g };
  const grades = db => { const r = {}; for (const p of db.produtos) { r[p.id] = {}; for (const c of p.cores) { r[p.id][c] = {}; for (const t of p.tams) r[p.id][c][t] = 0 } } for (const m of db.movs) r[m.prod][m.cor][m.tam] += m.q; return r };
  const valorEstoque = db => { const c = Object.fromEntries(db.produtos.map(p => [p.id, p.custo])); return soma(db.movs, m => m.q * c[m.prod]) };
  // código da etiqueta: referência (4) + cor (2) + numeração (2)
  const codigo = (p, cor, tam) => `${p.ref}${String(p.cores.indexOf(cor) + 1).padStart(2, '0')}${tam}`;
  const acharCodigo = (db, c) => { c = String(c).trim(); if (!/^\d{8}$/.test(c)) return null; const p = db.produtos.find(p => String(p.ref) === c.slice(0, 4)), cor = p?.cores[+c.slice(4, 6) - 1], tam = +c.slice(6); return cor && p.tams.includes(tam) ? { prod: p.id, cor, tam } : null };

  // ---- CREDIÁRIO: o saldo é sempre calculado, nunca gravado
  const aberto = p => p.valor - soma(p.pagos, x => x.valor);
  const parcelas = (db, cli) => db.parcelas.filter(p => (cli == null || p.cliente === cli) && aberto(p) > 0).sort((a, b) => a.venc - b.venc);
  const deve = (db, cli) => soma(parcelas(db, cli), aberto), vencidas = (db, cli, agora = Date.now()) => parcelas(db, cli).filter(p => p.venc < inicioDia(agora));

  // ---- CAIXA
  const caixaAberto = db => db.caixas.find(c => !c.fechado);
  const resumoCaixa = (db, c) => { const f = c.fechado || Infinity, r = db.receb.filter(x => x.data >= c.aberto && x.data <= f), formas = { PIX: 0, 'Cartão': 0, Dinheiro: 0 }; for (const x of r) formas[x.forma] += x.valor; const ajuste = soma(c.movs, m => m.valor); return { formas, total: soma(r, x => x.valor), crediario: soma(r, x => x.parcela ? x.valor : 0), ajuste, esperado: c.fundo + formas.Dinheiro + ajuste } };
  const exigeCaixa = db => caixaAberto(db) || erro('Abra o caixa antes de registrar.');

  // Toda alteração trabalha numa cópia. Se der erro, os dados originais ficam intactos.
  const operacao = fn => (db, dados, agora = Date.now()) => { const c = structuredClone(db); c.mexido = true; const r = fn(c, dados, agora); return { db: c, r } };
  const id = db => ++db.seq, mover = (db, m) => db.movs.push({ id: id(db), ...m });
  const naGrade = (p, cor, tam) => { if (!p.cores.includes(cor)) erro('Escolha a cor.'); if (!p.tams.includes(tam)) erro('Escolha a numeração.') };
  const temTudo = (db, itens) => { const k = {}; for (const i of itens) { naGrade(produto(db, i.prod), i.cor, i.tam); const c = JSON.stringify([i.prod, i.cor, i.tam]); k[c] = (k[c] || 0) + inteiro(i.q, 'Quantidade', 1) } for (const c in k) { const [p, cor, t] = JSON.parse(c), n = estoque(db, p, cor, t); if (k[c] > n) erro(`${produto(db, p).nome} ${cor} ${t}: ${n === 1 ? 'só há 1 par' : n ? `só há ${n} pares` : 'não há estoque'}.`) } };

  // ---- VENDA
  const calcular = (db, itens, descTipo, desc) => { const subtotal = soma(itens, i => produto(db, i.prod).preco * i.q), desconto = descTipo === '%' ? Math.round(subtotal * (desc || 0) / 100) : (desc || 0); return { subtotal, desconto, total: subtotal - desconto } };
  const registrarVenda = (db, d, agora) => {
    exigeCaixa(db); if (!d.itens.length) erro('O carrinho está vazio.');
    const vend = db.vendedores.find(v => v.id === d.vendedor) || erro('Escolha quem está vendendo.');
    const { subtotal, desconto, total } = calcular(db, d.itens, d.descTipo, d.desc); if (!Number.isFinite(desconto) || desconto < 0 || desconto > subtotal) erro('O desconto não pode ser maior que o subtotal.');
    temTudo(db, d.itens); const pag = d.pagamentos.filter(p => p.valor !== 0 || d.pagamentos.length === 1);
    if (!pag.length || pag.some(p => !FORMAS.includes(p.forma))) erro('Escolha a forma de pagamento.');
    if (pag.some(p => !Number.isInteger(p.valor) || p.valor < 0) || soma(pag, p => p.valor) !== total) erro('Os pagamentos precisam somar o total da venda.');
    if (pag.filter(p => p.forma === 'Crediário').length > 1 || pag.filter(p => p.forma === 'Vale').length > 1) erro('Use cada forma uma só vez.');
    const v = { id: id(db), num: ++db.numVenda, data: agora, vendedor: vend.id, cliente: d.cliente || null, subtotal, desconto, total, comissao: Math.round(total * vend.comissao / 100), itens: [], pagamentos: [] };
    for (const p of pag) {
      const g = { forma: p.forma, valor: p.valor };
      if (p.forma === 'Crediário') {
        const c = db.clientes.find(c => c.id === d.cliente) || erro('No crediário, escolha o cliente.'), n = inteiro(p.parcelas, 'Parcelas', 1); if (n > MAX_PARCELAS) erro(`O crediário vai até ${MAX_PARCELAS} parcelas.`);
        if (vencidas(db, c.id, agora).length) erro(`${c.nome} tem parcela vencida. Receba antes de vender no crediário.`);
        if (deve(db, c.id) + p.valor > c.limite) erro(`Passa do limite de ${c.nome}. Disponível: R$ ${((c.limite - deve(db, c.id)) / 100).toFixed(2).replace('.', ',')}.`);
        g.parcelas = n; dividir(p.valor, n).forEach((valor, i) => db.parcelas.push({ id: id(db), cliente: c.id, venda: v.id, num: v.num, n: i + 1, de: n, venc: maisMeses(agora, i + 1), valor, pagos: [] }));
      } else if (p.forma === 'Vale') { const x = db.vales.find(x => x.cod === String(p.vale || '').trim().toUpperCase()) || erro('Vale não encontrado. Confira o código.'); if (x.saldo < p.valor) erro(`O vale ${x.cod} tem R$ ${(x.saldo / 100).toFixed(2).replace('.', ',')}.`); x.saldo -= p.valor; g.vale = x.cod }
      else { if (p.forma === 'Cartão') g.vezes = p.vezes || 1; db.receb.push({ id: id(db), data: agora, forma: p.forma, valor: p.valor, venda: v.id }) }
      v.pagamentos.push(g);
    }
    let resto = desconto;
    d.itens.forEach((i, n) => {
      const p = produto(db, i.prod), bruto = p.preco * i.q, parte = n === d.itens.length - 1 ? resto : Math.min(resto, Math.floor(desconto * bruto / (subtotal || 1))); resto -= parte;
      v.itens.push({ id: id(db), prod: p.id, nome: p.nome, cor: i.cor, tam: i.tam, q: i.q, preco: p.preco, custo: p.custo, liquido: bruto - parte, trocados: 0 });
      mover(db, { prod: p.id, cor: i.cor, tam: i.tam, tipo: 'venda', q: -i.q, motivo: `Venda ${v.num}`, data: agora });
    });
    db.vendas.push(v); return v;
  };
  const vender = operacao(registrarVenda);

  const receberParcela = operacao((db, d, agora) => {
    exigeCaixa(db); const p = achar(db.parcelas, d.parcela, 'Parcela'), a = aberto(p); if (!a) erro('Esta parcela já foi paga.');
    if (!['PIX', 'Cartão', 'Dinheiro'].includes(d.forma)) erro('Escolha a forma de pagamento.'); if (!Number.isInteger(d.valor) || d.valor <= 0) erro('Informe um valor válido.'); if (d.valor > a) erro('O valor é maior que o saldo da parcela.');
    p.pagos.push({ data: agora, valor: d.valor, forma: d.forma }); db.receb.push({ id: id(db), data: agora, forma: d.forma, valor: d.valor, parcela: p.id }); return p;
  });

  // ---- TROCA E DEVOLUÇÃO
  const itemTroca = (db, d, agora) => { const v = achar(db.vendas, d.venda, 'Venda'), i = v.itens.find(i => i.id === d.item) || erro('Escolha o item.'); if (agora - v.data > PRAZO_TROCA * DIA) erro(`O prazo de troca é de ${PRAZO_TROCA} dias.`); if (i.trocados >= i.q) erro('Os pares deste item já foram trocados.'); return { v, i } };
  // mesmo modelo: um par volta e outro sai, sem mexer no valor
  const trocar = operacao((db, d, agora) => {
    const { v, i } = itemTroca(db, d, agora), p = produto(db, i.prod); naGrade(p, d.cor, d.tam); if (d.cor === i.cor && d.tam === i.tam) erro('Escolha uma cor ou numeração diferente.'); if (estoque(db, p.id, d.cor, d.tam) < 1) erro(`Não há ${p.nome} ${d.cor} ${d.tam} em estoque.`);
    const t = { id: id(db), num: ++db.numTroca, tipo: 'troca', data: agora, vendaNum: v.num, nome: p.nome, de: [i.cor, i.tam], para: [d.cor, d.tam], valor: 0, custo: 0 };
    mover(db, { prod: p.id, cor: i.cor, tam: i.tam, tipo: 'troca', q: 1, motivo: `Troca ${t.num}, voltou`, data: agora }); mover(db, { prod: p.id, cor: d.cor, tam: d.tam, tipo: 'troca', q: -1, motivo: `Troca ${t.num}, saiu`, data: agora }); i.trocados++; db.trocas.push(t); return t;
  });
  // outro modelo: o par volta e o cliente leva um vale no valor que pagou
  const devolver = operacao((db, d, agora) => {
    const { v, i } = itemTroca(db, d, agora), valor = Math.floor(i.liquido * (i.trocados + 1) / i.q) - Math.floor(i.liquido * i.trocados / i.q), num = ++db.numTroca, cod = `V${num}${String((num * 37 + 11) % 97).padStart(2, '0')}`;
    mover(db, { prod: i.prod, cor: i.cor, tam: i.tam, tipo: 'devolução', q: 1, motivo: `Devolução ${num}`, data: agora }); i.trocados++;
    const x = { id: id(db), cod, valor, saldo: valor, data: agora, cliente: v.cliente }; db.vales.push(x); db.trocas.push({ id: id(db), num, tipo: 'vale', data: agora, vendaNum: v.num, vendedor: v.vendedor, prod: i.prod, nome: i.nome, de: [i.cor, i.tam], cod, valor, custo: i.custo, comissao: Math.round(valor * v.comissao / (v.total || 1)) }); return x;
  });

  // ---- CONDICIONAL: o cliente leva para provar em casa
  const levar = operacao((db, d, agora) => {
    if (!d.itens.length) erro('Escolha ao menos um par.'); const c = db.clientes.find(c => c.id === d.cliente) || erro('Na condicional, escolha o cliente.'), vend = db.vendedores.find(v => v.id === d.vendedor) || erro('Escolha quem está vendendo.'); temTudo(db, d.itens);
    const dias = inteiro(d.dias, 'Prazo', 1), x = { id: id(db), num: ++db.numCond, data: agora, prazo: inicioDia(agora + dias * DIA), cliente: c.id, vendedor: vend.id, fechada: null, venda: null, itens: d.itens.flatMap(i => Array.from({ length: i.q }, () => ({ id: id(db), prod: i.prod, cor: i.cor, tam: i.tam }))) };
    for (const i of x.itens) mover(db, { prod: i.prod, cor: i.cor, tam: i.tam, tipo: 'condicional', q: -1, motivo: `Condicional ${x.num}`, data: agora }); db.condicionais.push(x); return x;
  });
  // tudo volta ao estoque e o que ficou vira venda, na mesma operação
  const voltar = operacao((db, d, agora) => {
    const x = achar(db.condicionais, d.condicional, 'Condicional'); if (x.fechada) erro('Esta condicional já foi fechada.');
    for (const i of x.itens) mover(db, { prod: i.prod, cor: i.cor, tam: i.tam, tipo: 'condicional', q: 1, motivo: `Condicional ${x.num}, voltou`, data: agora }); x.fechada = agora;
    const ficou = x.itens.filter(i => d.ficou.includes(i.id)).map(i => ({ prod: i.prod, cor: i.cor, tam: i.tam, q: 1 })); if (!ficou.length) return null;
    const v = registrarVenda(db, { itens: ficou, vendedor: x.vendedor, cliente: x.cliente, descTipo: 'R$', desc: 0, pagamentos: d.pagamentos }, agora); x.venda = v.num; return v;
  });

  // ---- CANCELAMENTO: só no caixa aberto. Desfaz estoque, recebimento, parcelas e vale
  const podeCancelar = (db, v) => { const c = caixaAberto(db); return !!c && v.data >= c.aberto && db.vendas.some(x => x.id === v.id) };
  const cancelar = operacao((db, d, agora) => {
    const c = exigeCaixa(db), v = achar(db.vendas, d.venda, 'Venda'), motivo = (d.motivo || '').trim(); if (v.data < c.aberto) erro('Só dá para cancelar venda do caixa aberto. Use a troca.'); if (v.itens.some(i => i.trocados)) erro('Esta venda já teve troca e não pode ser cancelada.'); if (db.parcelas.some(p => p.venda === v.id && p.pagos.length)) erro('Esta venda já tem parcela paga.'); if (!motivo) erro('Informe o motivo.');
    for (const i of v.itens) mover(db, { prod: i.prod, cor: i.cor, tam: i.tam, tipo: 'cancelamento', q: i.q, motivo: `Venda ${v.num} cancelada`, data: agora });
    for (const p of v.pagamentos) if (p.vale) achar(db.vales, db.vales.find(x => x.cod === p.vale)?.id, 'Vale').saldo += p.valor;
    db.receb = db.receb.filter(r => r.venda !== v.id); db.parcelas = db.parcelas.filter(p => p.venda !== v.id); db.vendas = db.vendas.filter(x => x.id !== v.id); (db.canceladas ||= []).push({ id: v.id, num: v.num, total: v.total, data: agora, motivo }); return v;
  });

  // ---- LISTA DE ESPERA: o cliente quer um número que acabou
  const esperar = operacao((db, d, agora) => { const c = db.clientes.find(c => c.id === d.cliente) || erro('Escolha o cliente.'), p = produto(db, d.prod); naGrade(p, d.cor, d.tam); if (estoque(db, p.id, d.cor, d.tam) > 0) erro('Este número já está na loja.'); if ((db.esperas ||= []).some(x => x.cliente === c.id && x.prod === p.id && x.cor === d.cor && x.tam === d.tam)) erro(`${c.nome} já está na lista deste número.`); const x = { id: id(db), cliente: c.id, prod: p.id, cor: d.cor, tam: d.tam, data: agora }; db.esperas.push(x); return x });
  const tirarEspera = operacao((db, d) => { achar(db.esperas || [], d.espera, 'Pedido'); db.esperas = db.esperas.filter(x => x.id !== d.espera) });
  const esperas = db => { const G = grades(db); return (db.esperas || []).map(x => ({ ...x, tem: G[x.prod][x.cor][x.tam] || 0 })).sort((a, b) => (b.tem > 0) - (a.tem > 0) || a.data - b.data) };

  // ---- CADASTROS E ESTOQUE
  const salvarProduto = operacao((db, d, agora) => {
    const nome = (d.nome || '').trim(), cat = (d.cat || '').trim(), marca = (d.marca || '').trim(), cores = [...new Set((d.cores || []).map(c => c.trim()).filter(Boolean))], de = Number(d.de), ate = Number(d.ate);
    if (!nome) erro('Informe o nome do modelo.'); if (!cat) erro('Informe a categoria.'); if (db.produtos.some(p => p.id !== d.id && p.nome.toLowerCase() === nome.toLowerCase())) erro('Já existe um modelo com esse nome.');
    if (!Number.isInteger(d.custo) || d.custo < 0) erro('Informe um custo válido.'); if (!Number.isInteger(d.preco) || d.preco <= 0) erro('Informe um preço válido.'); if (!cores.length) erro('Informe ao menos uma cor.');
    if (!Number.isInteger(de) || !Number.isInteger(ate) || de < 15 || ate > 50 || de > ate) erro('A numeração precisa ficar entre 15 e 50.'); const tams = Array.from({ length: ate - de + 1 }, (_, i) => de + i), base = { nome, cat, marca, custo: d.custo, preco: d.preco, cores, tams };
    if (d.id) { const p = produto(db, d.id); if (db.movs.some(m => m.prod === p.id && (!cores.includes(m.cor) || !tams.includes(m.tam)))) erro('Uma cor ou numeração com histórico não pode ser retirada.'); if (p.cores.some((c, i) => cores[i] !== c)) erro('Acrescente cores novas no fim, para não mudar as etiquetas.'); Object.assign(p, base); return p.id }
    const n = { id: id(db), ref: Math.max(1000, ...db.produtos.map(p => p.ref)) + 1, criado: agora, ...base }; db.produtos.push(n); return n.id;
  });
  const entrada = operacao((db, d, agora) => {
    const p = produto(db, d.prod); let n = 0; if (!(d.motivo || '').trim()) erro('Informe o fornecedor ou motivo.');
    for (const [t, v] of Object.entries(d.grade)) { if (v === '' || v == null) continue; const q = inteiro(v, `Numeração ${t}`); naGrade(p, d.cor, +t); if (q) { mover(db, { prod: p.id, cor: d.cor, tam: +t, tipo: 'entrada', q, motivo: d.motivo.trim(), data: agora }); n += q } }
    if (!n) erro('Informe a quantidade de ao menos uma numeração.'); return n;
  });
  const ajustar = operacao((db, d, agora) => { const p = produto(db, d.prod); naGrade(p, d.cor, d.tam); if (!(d.motivo || '').trim()) erro('Informe o motivo.'); const dif = inteiro(d.contado, 'Quantidade contada') - estoque(db, p.id, d.cor, d.tam); if (!dif) erro('A quantidade contada é igual ao estoque.'); mover(db, { prod: p.id, cor: d.cor, tam: d.tam, tipo: 'ajuste', q: dif, motivo: d.motivo.trim(), data: agora }) });
  const salvarCliente = operacao((db, d, agora) => { const nome = (d.nome || '').trim(), fone = (d.fone || '').trim(); if (nome.length < 3) erro('Informe o nome do cliente.'); if (!Number.isInteger(d.limite) || d.limite < 0) erro('Informe um limite válido.'); if (db.clientes.some(c => c.id !== d.id && c.nome.toLowerCase() === nome.toLowerCase())) erro('Já existe um cliente com esse nome.'); const b = { nome, fone, numero: d.numero || '', limite: d.limite }; if (d.id) { Object.assign(cliente(db, d.id), b); return d.id } const n = { id: id(db), criado: agora, ...b }; db.clientes.push(n); return n.id });
  const salvarVendedor = operacao((db, d) => { const nome = (d.nome || '').trim(), c = Number(d.comissao); if (!nome) erro('Informe o nome.'); if (!(c >= 0 && c <= 30)) erro('A comissão precisa ficar entre 0 e 30%.'); if (!Number.isInteger(d.meta) || d.meta < 0) erro('Informe uma meta válida.'); const b = { nome, comissao: c, meta: d.meta }; if (d.id) { Object.assign(vendedor(db, d.id), b); return d.id } const n = { id: id(db), ...b }; db.vendedores.push(n); return n.id });

  const abrirCaixa = operacao((db, d, agora) => { if (caixaAberto(db)) erro('O caixa já está aberto.'); if (!Number.isInteger(d.fundo) || d.fundo < 0) erro('Informe o fundo de troco.'); const c = { id: id(db), aberto: agora, fechado: null, fundo: d.fundo, movs: [] }; db.caixas.push(c); return c });
  const moverCaixa = operacao((db, d, agora) => { const c = exigeCaixa(db); if (!Number.isInteger(d.valor) || d.valor <= 0) erro('Informe um valor válido.'); if (!(d.motivo || '').trim()) erro('Informe o motivo.'); if (d.tipo === 'retirada' && d.valor > resumoCaixa(db, c).esperado) erro('A retirada é maior que o dinheiro em caixa.'); c.movs.push({ data: agora, tipo: d.tipo, valor: d.tipo === 'retirada' ? -d.valor : d.valor, motivo: d.motivo.trim() }) });
  const fecharCaixa = operacao((db, d, agora) => { const c = exigeCaixa(db); if (!Number.isInteger(d.contado) || d.contado < 0) erro('Informe o valor contado.'); const e = resumoCaixa(db, c).esperado; Object.assign(c, { fechado: agora, esperado: e, contado: d.contado, diferenca: d.contado - e }); return c });

  // ---- RELATÓRIOS: Início, Equipe e Relatórios usam a mesma função
  const relatorio = (db, ini, fim) => {
    const dentro = x => x.data >= ini && x.data <= fim, vendas = db.vendas.filter(dentro), dev = db.trocas.filter(t => t.tipo === 'vale' && dentro(t)), pr = {}, tm = {}, eq = {};
    const P = (i, q, val, custo) => { const x = pr[i.prod] ||= { prod: i.prod, nome: i.nome, q: 0, faturado: 0, lucro: 0 }; x.q += q; x.faturado += val; x.lucro += val - custo }, E = id => eq[id] ||= { id, vendas: 0, pares: 0, faturado: 0, comissao: 0 };
    for (const v of vendas) { const e = E(v.vendedor); e.vendas++; e.faturado += v.total; e.comissao += v.comissao; for (const i of v.itens) { P(i, i.q, i.liquido, i.custo * i.q); tm[i.tam] = (tm[i.tam] || 0) + i.q; e.pares += i.q } }
    for (const t of dev) { P(t, -1, -t.valor, -t.custo); tm[t.de[1]] = (tm[t.de[1]] || 0) - 1; const e = E(t.vendedor); e.pares--; e.faturado -= t.valor; e.comissao -= t.comissao }
    const itens = Object.values(pr).sort((a, b) => b.faturado - a.faturado), faturado = soma(itens, i => i.faturado); let ac = 0;
    for (const i of itens) { i.classe = ac < faturado * .8 ? 'A' : ac < faturado * .95 ? 'B' : 'C'; ac += i.faturado }
    const pares = soma(itens, i => i.q);
    return { vendas, itens, faturado, pares, lucro: soma(itens, i => i.lucro), devolvido: soma(dev, t => t.valor), ticket: vendas.length ? Math.round(faturado / vendas.length) : 0, pa: vendas.length ? pares / vendas.length : 0, tams: Object.entries(tm).filter(([, q]) => q > 0).map(([t, q]) => ({ t: +t, q })).sort((a, b) => a.t - b.t), equipe: Object.values(eq).sort((a, b) => b.faturado - a.faturado) };
  };
  // compra sugerida: o que vendeu em 30 dias menos o que ainda há
  const reposicao = (db, agora = Date.now()) => { const s = {}, G = grades(db), r = []; for (const v of db.vendas) if (v.data > agora - 30 * DIA) for (const i of v.itens) { const k = JSON.stringify([i.prod, i.cor, i.tam]); s[k] = (s[k] || 0) + i.q } for (const k in s) { const [prod, cor, tam] = JSON.parse(k), q = G[prod][cor][tam]; if (s[k] > q) r.push({ prod, cor, tam, vendeu: s[k], tem: q, comprar: s[k] - q }) } return r.sort((a, b) => a.tem - b.tem || b.comprar - a.comprar) };
  const parados = (db, dias = 45, agora = Date.now()) => { const u = {}; for (const v of db.vendas) for (const i of v.itens) u[i.prod] = Math.max(u[i.prod] || 0, v.data); return db.produtos.filter(p => (u[p.id] || p.criado) < agora - dias * DIA).map(p => { const q = estoque(db, p.id); return { p, q, valor: q * p.custo, dias: Math.floor((agora - (u[p.id] || p.criado)) / DIA) } }).filter(x => x.q > 0).sort((a, b) => b.valor - a.valor) };
  return { FORMAS, PRAZO_TROCA, MAX_PARCELAS, DIA, produto, cliente, vendedor, dividir, maisMeses, inicioDia, estoque, grade, grades, valorEstoque, codigo, acharCodigo, aberto, parcelas, deve, vencidas, caixaAberto, resumoCaixa, calcular, vender, receberParcela, trocar, devolver, levar, voltar, podeCancelar, cancelar, esperar, tirarEspera, esperas, salvarProduto, entrada, ajustar, salvarCliente, salvarVendedor, abrirCaixa, moverCaixa, fecharCaixa, relatorio, reposicao, parados };
})();
if (typeof module !== 'undefined') module.exports = Regras;
