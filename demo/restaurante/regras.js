// REGRAS DO RESTAURANTE. Não conhece a tela: recebe os dados, devolve dados novos ou lança um erro.
// Dinheiro é inteiro em centavos. Nome e preço são gravados no item, então mudar o cardápio não muda contas antigas.
const Regras = (() => {
  const erro = m => { throw new Error(m) }, soma = (l, f) => l.reduce((t, x) => t + f(x), 0);
  const FORMAS = ['PIX', 'Cartão', 'Dinheiro'], TAXA = 10, FLUXO = ['fila', 'preparo', 'pronto', 'entregue'];
  const comanda = (db, id) => db.comandas.find(c => c.id === id) || erro('Comanda não encontrada.');
  const aberta = (db, id) => { const c = comanda(db, id); if (c.fechada) erro('Esta conta já foi fechada.'); return c };
  const prato = (db, id) => db.cardapio.find(p => p.id === id) || erro('Item não encontrado no cardápio.');

  // ---- consultas
  const daMesa = (db, mesa) => db.comandas.find(c => c.mesa === mesa && !c.fechada);
  const validos = c => c.itens.filter(i => !i.cancelado);
  const conta = (c, comTaxa = true) => { const subtotal = soma(validos(c), i => i.preco * i.q), servico = comTaxa ? Math.round(subtotal * TAXA / 100) : 0; return { subtotal, servico, total: subtotal + servico } };
  // divide em centavos: 100,00 por 3 vira 33,34 + 33,33 + 33,33
  const dividir = (total, n) => { if (!Number.isInteger(n) || n < 1 || n > 30) erro('Divida entre 1 e 30 pessoas.'); const base = Math.floor(total / n), sobra = total - base * n; return Array.from({ length: n }, (_, i) => base + (i < sobra ? 1 : 0)) };
  const cozinha = db => db.comandas.filter(c => !c.fechada).flatMap(c => validos(c).filter(i => i.status !== 'entregue').map(i => ({ c, i }))).sort((a, b) => a.i.hora - b.i.hora);

  // Toda alteração trabalha numa cópia. Se der erro, os dados originais ficam intactos.
  const operacao = fn => (db, dados, agora = Date.now()) => { const c = structuredClone(db); c.mexido = true; const r = fn(c, dados, agora); return { db: c, r } };
  const id = db => ++db.seq, inteiro = (v, nome, max) => { const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > max) erro(`${nome}: informe um número de 1 a ${max}.`); return n };

  const abrir = operacao((db, d, agora) => {
    const m = db.mesas.find(m => m.id === d.mesa) || erro('Mesa não encontrada.'); if (daMesa(db, m.id)) erro(`${m.nome} já está ocupada.`);
    const c = { id: id(db), num: ++db.numComanda, mesa: m.id, nomeMesa: m.nome, pessoas: inteiro(d.pessoas, 'Pessoas', 30), aberta: agora, fechada: null, itens: [], pagamentos: [] }; db.comandas.push(c); return c;
  });
  const lancar = operacao((db, d, agora) => {
    const c = aberta(db, d.comanda); if (!d.itens.length) erro('Escolha ao menos um item.');
    for (const x of d.itens) { const p = prato(db, x.prod); if (!p.ativo) erro(`${p.nome} está em falta.`); c.itens.push({ id: id(db), prod: p.id, nome: p.nome, cat: p.cat, preco: p.preco, q: inteiro(x.q, 'Quantidade', 50), obs: (x.obs || '').trim(), hora: agora, status: p.cozinha ? 'fila' : 'entregue', cancelado: '' }) }
    return c;
  });
  const avancar = operacao((db, d) => {
    const c = aberta(db, d.comanda), i = c.itens.find(i => i.id === d.item) || erro('Item não encontrado.');
    if (i.cancelado) erro('Este item foi cancelado.'); if (i.status === 'entregue') erro('Este item já foi entregue.');
    // d.de evita avançar duas vezes quando duas telas tocam no mesmo item
    if (d.de && d.de !== i.status) erro('Este item já mudou de etapa.'); i.status = FLUXO[FLUXO.indexOf(i.status) + 1]; return i;
  });
  const cancelar = operacao((db, d) => { const c = aberta(db, d.comanda), i = c.itens.find(i => i.id === d.item) || erro('Item não encontrado.'); if (i.cancelado) erro('Este item já foi cancelado.'); if (!(d.motivo || '').trim()) erro('Informe o motivo.'); i.cancelado = d.motivo.trim() });
  const mudarMesa = operacao((db, d) => { const c = aberta(db, d.comanda), m = db.mesas.find(m => m.id === d.mesa) || erro('Escolha a mesa.'); if (daMesa(db, m.id)) erro(`${m.nome} já está ocupada.`); c.mesa = m.id; c.nomeMesa = m.nome });
  const fechar = operacao((db, d, agora) => {
    const c = aberta(db, d.comanda), x = conta(c, d.comTaxa);
    if (!validos(c).length) { if (d.pagamentos.length) erro('Não há itens para cobrar.'); db.comandas = db.comandas.filter(o => o !== c); return null }
    if (validos(c).some(i => i.status !== 'entregue')) erro('Ainda há itens na cozinha. Entregue ou cancele antes de fechar.');
    if (d.pagamentos.some(p => !FORMAS.includes(p.forma))) erro('Escolha a forma de cada pagamento.');
    if (d.pagamentos.some(p => !Number.isInteger(p.valor) || p.valor < 0) || soma(d.pagamentos, p => p.valor) !== x.total) erro('A soma dos pagamentos precisa ser igual ao total.');
    Object.assign(c, x, { pagamentos: d.pagamentos.map(p => ({ ...p })), fechada: agora }); return c;
  });
  const retirar = operacao((db, d, agora) => { if (!Number.isInteger(d.valor) || d.valor <= 0) erro('Informe um valor válido.'); if (!(d.motivo || '').trim()) erro('Informe o motivo.'); if (d.valor > caixa(db, d.ini, agora).esperado) erro('A retirada é maior que o dinheiro em caixa.'); db.retiradas.push({ id: id(db), valor: d.valor, motivo: d.motivo.trim(), data: agora }) });
  const salvarPrato = operacao((db, d) => {
    const nome = (d.nome || '').trim(), cat = (d.cat || '').trim(); if (!nome) erro('Informe o nome.'); if (!cat) erro('Informe a categoria.'); if (!Number.isInteger(d.preco) || d.preco <= 0) erro('Informe um preço válido.');
    if (db.cardapio.some(p => p.id !== d.id && p.nome.toLowerCase() === nome.toLowerCase())) erro('Já existe um item com esse nome.');
    const b = { nome, cat, preco: d.preco, cozinha: !!d.cozinha, ativo: d.ativo !== false }; if (d.id) { Object.assign(prato(db, d.id), b); return d.id } const n = { id: id(db), ...b }; db.cardapio.push(n); return n.id;
  });

  // o Caixa usa esta mesma função com o dia de hoje, por isso os números batem
  const relatorio = (db, ini, fim) => {
    const contas = db.comandas.filter(c => c.fechada && c.fechada >= ini && c.fechada <= fim), pr = {}, horas = {}, formas = Object.fromEntries(FORMAS.map(f => [f, 0]));
    for (const c of contas) { for (const i of validos(c)) { const x = pr[i.prod] ||= { prod: i.prod, nome: i.nome, q: 0, total: 0 }; x.q += i.q; x.total += i.preco * i.q } for (const p of c.pagamentos) formas[p.forma] += p.valor; const h = new Date(c.aberta).getHours(); horas[h] = (horas[h] || 0) + c.total }
    const faturado = soma(contas, c => c.total);
    return { contas, faturado, servico: soma(contas, c => c.servico), pessoas: soma(contas, c => c.pessoas), ticket: contas.length ? Math.round(faturado / contas.length) : 0, formas, itens: Object.values(pr).sort((a, b) => b.q - a.q || b.total - a.total), horas: Object.entries(horas).map(([h, v]) => ({ h: +h, v })).sort((a, b) => a.h - b.h) };
  };
  const caixa = (db, ini, fim) => { const r = relatorio(db, ini, fim), retiradas = db.retiradas.filter(x => x.data >= ini && x.data <= fim), saiu = soma(retiradas, x => x.valor); return { ...r, retiradas, saiu, fundo: db.fundo, esperado: db.fundo + r.formas.Dinheiro - saiu } };
  return { FORMAS, TAXA, comanda, daMesa, validos, conta, dividir, cozinha, abrir, lancar, avancar, cancelar, mudarMesa, fechar, retirar, salvarPrato, relatorio, caixa };
})();
if (typeof module !== 'undefined') module.exports = Regras;
