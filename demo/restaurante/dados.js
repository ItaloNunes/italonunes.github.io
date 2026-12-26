// DADOS FICTÍCIOS. 30 dias de contas fechadas e algumas mesas abertas agora.
const Dados = (() => {
  const L = [['Bolinho de queijo', 'Entradas', 2800, 1], ['Caldo do dia', 'Entradas', 1600, 1], ['Salada da casa', 'Entradas', 2400, 1], ['Carne de sol com macaxeira', 'Pratos', 6200, 1], ['Frango grelhado', 'Pratos', 3900, 1], ['Peixe ao molho de coco', 'Pratos', 6800, 1], ['Risoto de camarão', 'Pratos', 7400, 1], ['Massa ao molho de tomate', 'Pratos', 3600, 1], ['Hambúrguer da casa', 'Pratos', 3400, 1], ['Prato infantil', 'Pratos', 2200, 1], ['Pudim', 'Sobremesas', 1400, 1], ['Bolo de chocolate', 'Sobremesas', 1700, 1], ['Água', 'Bebidas', 500, 0], ['Refrigerante', 'Bebidas', 800, 0], ['Suco natural', 'Bebidas', 1100, 1], ['Cerveja', 'Bebidas', 1300, 0], ['Café', 'Bebidas', 600, 0]];
  const criar = (agora = Date.now()) => {
    let s = 2121; const r = () => (s = (s * 48271) % 2147483647) / 2147483647, ri = (a, b) => a + Math.floor(r() * (b - a + 1)), de = l => l[ri(0, l.length - 1)], H = 36e5, M = 6e4;
    const db = { v: 1, seq: 0, numComanda: 1200, semente: agora, mexido: false, fundo: 20000, mesas: [], cardapio: [], comandas: [], retiradas: [] }, id = () => ++db.seq;
    const z = new Date(agora); z.setHours(0, 0, 0, 0); const dia = n => { const d = new Date(z); d.setDate(d.getDate() - n); return +d };
    db.mesas = Array.from({ length: 12 }, (_, i) => ({ id: id(), nome: 'Mesa ' + (i + 1), lugares: i < 4 ? 2 : i < 10 ? 4 : 8 }));
    db.cardapio = L.map(l => ({ id: id(), nome: l[0], cat: l[1], preco: l[2], cozinha: !!l[3], ativo: l[0] !== 'Bolo de chocolate' }));
    const cat = c => db.cardapio.filter(p => p.cat === c && p.ativo), item = (p, q, hora, status = 'entregue', obs = '') => ({ id: id(), prod: p.id, nome: p.nome, cat: p.cat, preco: p.preco, q, obs, hora, status: p.cozinha ? status : 'entregue', cancelado: '' });
    const pedido = (n, t) => { const l = []; if (r() < .5) l.push(item(de(cat('Entradas')), 1, t)); for (let i = 0; i < n; i++) { const p = de(cat('Pratos')), x = l.find(x => x.prod === p.id); x ? x.q++ : l.push(item(p, 1, t)) } l.push(item(de(cat('Bebidas')), n, t)); if (r() < .35) l.push(item(de(cat('Sobremesas')), ri(1, n), t + 30 * M)); return l };
    const datas = [];
    for (let d = 30; d >= 0; d--) { const sem = new Date(dia(d)).getDay(), n = [22, 9, 11, 12, 14, 21, 25][sem]; for (let i = 0; i < n; i++) { const t = dia(d) + (r() < .45 ? 11.5 + r() * 2.5 : 18.5 + r() * 3) * H; if (t + 90 * M < agora) datas.push([t, 1]) } }
    // se a demo for aberta cedo, hoje ainda precisa ter movimento
    const hoje = datas.filter(d => d[0] >= dia(0)).length, ini = agora - dia(0) > 11.5 * H ? dia(0) + 11 * H : dia(0); for (let i = hoje; i < 5; i++) datas.push([ini + (agora - ini) * (.05 + i * .13), 0]);
    datas.sort((a, b) => a[0] - b[0]).forEach(([t, normal]) => {
      const pessoas = de([1, 2, 2, 2, 3, 4, 4, 5]), m = de(db.mesas), c = { id: id(), num: ++db.numComanda, mesa: m.id, nomeMesa: m.nome, pessoas, aberta: t, fechada: normal ? t + ri(45, 88) * M : t + (agora - ini) * .3, itens: pedido(pessoas, t + (normal ? 4 * M : 0)), pagamentos: [] };
      const sub = c.itens.reduce((x, i) => x + i.preco * i.q, 0), servico = r() < .92 ? Math.round(sub / 10) : 0; Object.assign(c, { subtotal: sub, servico, total: sub + servico });
      const partes = r() < .25 && pessoas > 1 ? 2 : 1, um = Math.ceil(c.total / partes); c.pagamentos = Array.from({ length: partes }, (_, i) => ({ forma: de(['PIX', 'PIX', 'Cartão', 'Cartão', 'Cartão', 'Dinheiro']), valor: i ? c.total - um : partes === 1 ? c.total : um })); db.comandas.push(c);
    });
    const P = n => db.cardapio.find(p => p.nome === n);
    [[2, 2, 52, [['Carne de sol com macaxeira', 1, 45, 'entregue'], ['Cerveja', 2, 48], ['Pudim', 2, 7, 'preparo']]], [4, 4, 34, [['Bolinho de queijo', 1, 30, 'entregue'], ['Risoto de camarão', 2, 16, 'pronto'], ['Frango grelhado', 2, 16, 'preparo', 'Um sem salada'], ['Suco natural', 4, 30, 'entregue']]], [6, 3, 12, [['Hambúrguer da casa', 2, 9, 'preparo', 'Sem cebola'], ['Prato infantil', 1, 9, 'fila'], ['Refrigerante', 3, 11]]], [7, 2, 71, [['Peixe ao molho de coco', 1, 60, 'entregue'], ['Água', 2, 66], ['Café', 2, 12]]], [11, 6, 5, [['Caldo do dia', 3, 3, 'fila'], ['Salada da casa', 1, 3, 'fila', 'Molho separado'], ['Água', 6, 4]]]].forEach(([m, pessoas, min, l]) => { const x = db.mesas[m - 1]; db.comandas.push({ id: id(), num: ++db.numComanda, mesa: x.id, nomeMesa: x.nome, pessoas, aberta: agora - min * M, fechada: null, itens: l.map(([n, q, a, st, obs]) => item(P(n), q, agora - a * M, st, obs)), pagamentos: [] }) });
    return db;
  };
  return { criar };
})();
if (typeof module !== 'undefined') module.exports = Dados;
