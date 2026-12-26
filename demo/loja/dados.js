// DADOS FICTÍCIOS. Primeiro sorteia as vendas, depois calcula as entradas que explicam o estoque final.
const Dados = (() => {
  const C = [ // nome, categoria, custo, preço, mínimo, estoque final, vendas em 60 dias, desenho
    ['Zafir X2 128 GB', 'Celulares', 98000, 139900, 2, 5, 13, 'celular'], ['Zafir X2 256 GB', 'Celulares', 121000, 169900, 2, 3, 7, 'celular'],
    ['Zafir Lite 64 GB', 'Celulares', 56000, 79900, 2, 2, 11, 'celular'], ['Orbi Max 256 GB', 'Celulares', 214000, 289900, 1, 2, 0, 'celular'],
    ['Película de vidro', 'Capas e películas', 450, 2500, 20, 64, 88, 'pelicula'], ['Capa de silicone', 'Capas e películas', 900, 3990, 15, 12, 61, 'capa'],
    ['Capa carteira', 'Capas e películas', 1800, 5990, 6, 17, 0, 'capa'], ['Carregador 20 W', 'Carregadores e cabos', 2900, 7990, 8, 21, 34, 'carregador'],
    ['Carregador veicular', 'Carregadores e cabos', 1700, 4990, 5, 13, 9, 'carregador'], ['Cabo USB-C 1 m', 'Carregadores e cabos', 800, 2990, 15, 9, 52, 'cabo'],
    ['Cabo USB-C 2 m', 'Carregadores e cabos', 1200, 3990, 10, 26, 23, 'cabo'], ['Bateria portátil 10.000 mAh', 'Carregadores e cabos', 5200, 11990, 4, 8, 12, 'bateria'],
    ['Fone sem fio', 'Áudio', 6400, 14990, 5, 14, 19, 'fone'], ['Fone com fio', 'Áudio', 1100, 3490, 8, 31, 17, 'fone'],
    ['Caixa de som portátil', 'Áudio', 8900, 18990, 3, 3, 8, 'som'], ['Relógio inteligente', 'Acessórios', 11200, 24990, 3, 7, 6, 'relogio'],
    ['Suporte veicular', 'Acessórios', 1500, 4490, 5, 16, 0, 'suporte'], ['Cartão de memória 128 GB', 'Acessórios', 3600, 7990, 5, 11, 14, 'cartao']];
  const CLIENTES = ['Ana Exemplo', 'Bruno Modelo', 'Carla Teste', 'Diego Amostra', 'Elisa Fictícia'];
  const criar = (agora = Date.now()) => {
    let s = 20260; const r = () => (s = (s * 48271) % 2147483647) / 2147483647, ri = (a, b) => a + Math.floor(r() * (b - a + 1));
    const db = { v: 1, seq: 0, numVenda: 1000, semente: agora, mexido: false, produtos: [], aparelhos: [], movs: [], vendas: [] }, id = () => ++db.seq;
    const zero = new Date(agora); zero.setHours(0, 0, 0, 0);
    const dia = n => { const d = new Date(zero); d.setDate(d.getDate() - n); return d.getTime() }, H = 36e5;
    const hora = n => { if (n) return dia(n) + 8.5 * H + r() * 9.5 * H; const ini = agora - dia(0) > 9 * H ? dia(0) + 8.5 * H : dia(0); return ini + r() * (Math.min(agora, dia(0) + 18 * H) - ini) };
    let ns = 100000; const aparelho = prod => { let i = '00123456' + ns; ns += 37; i += Regras.luhn(i); const a = { id: id(), prod, imei: i, status: 'disponivel' }; db.aparelhos.push(a); return a };
    db.produtos = C.map(c => ({ id: id(), nome: c[0], cat: c[1], custo: c[2], preco: c[3], min: c[4], serial: c[1] === 'Celulares', foto: 'i:' + c[7], criado: dia(75) }));
    // cada unidade vendida vira uma ficha; as fichas são distribuídas em vendas de 1 a 3 itens
    const fichas = []; C.forEach((c, i) => { let n = c[6]; while (n > 0) { const q = db.produtos[i].serial ? 1 : Math.min(n, r() < .25 ? 2 : 1); fichas.push([i, q]); n -= q } });
    for (let i = fichas.length - 1; i > 0; i--) { const j = ri(0, i); [fichas[i], fichas[j]] = [fichas[j], fichas[i]] }
    const cestas = []; while (fichas.length) { const cesta = []; for (let n = ri(1, 3); n && fichas.length; n--) { const f = fichas.pop(); if (cesta.some(x => x[0] === f[0])) { fichas.unshift(f); break } cesta.push(f) } cestas.push(cesta) }
    const datas = cestas.map((_, i) => hora(i < 6 ? 0 : 1 + Math.floor((i - 6) / (cestas.length - 6) * 59))).sort((a, b) => a - b);
    const vend = {}, novo = {};
    cestas.forEach((cesta, n) => {
      const data = datas[n], sub = cesta.reduce((t, [i, q]) => t + C[i][3] * q, 0), desconto = r() < .2 ? Math.floor(sub * .05 / 100) * 100 : 0;
      const forma = sub > 70000 && r() < .45 ? 'Crediário' : ['PIX', 'PIX', 'Cartão', 'Cartão', 'Dinheiro'][ri(0, 4)];
      const v = { id: id(), num: ++db.numVenda, data, forma, parcelas: forma === 'Crediário' ? ri(3, 10) : 1, cliente: forma === 'Crediário' ? CLIENTES[ri(0, 4)] : '', subtotal: sub, desconto, total: sub - desconto, itens: [] };
      let resto = desconto;
      cesta.forEach(([i, q], k) => {
        const p = db.produtos[i], bruto = p.preco * q, parte = k === cesta.length - 1 ? resto : Math.floor(desconto * bruto / sub); resto -= parte;
        const it = { prod: p.id, nome: p.nome, q, preco: p.preco, custo: p.custo, liquido: bruto - parte };
        if (p.serial) { const a = aparelho(p.id); a.status = 'vendido'; a.venda = v.id; it.ap = a.id; it.imei = a.imei }
        v.itens.push(it); db.movs.push({ id: id(), prod: p.id, tipo: 'venda', q: -q, motivo: 'Venda ' + v.num, data, venda: v.id, ap: it.ap });
        const alvo = data < dia(30) ? vend : novo; (alvo[i] ||= []).push([q, it.ap]);
      }); db.vendas.push(v);
    });
    const extra = { 4: [['saida', -2, 'Avaria', 12]], 9: [['ajuste', -1, 'Contagem de estoque', 8]], 13: [['ajuste', 1, 'Contagem de estoque', 8]] };
    C.forEach((c, i) => {
      const p = db.produtos[i], ent = (q, n, motivo, ap) => q > 0 && db.movs.push({ id: id(), prod: p.id, tipo: 'entrada', q, motivo, data: dia(n) + 8 * H, ap });
      if (p.serial) {
        (vend[i] || []).forEach(x => ent(1, 75, 'Estoque inicial', x[1])); (novo[i] || []).forEach(x => ent(1, 31, 'Compra de fornecedor', x[1]));
        for (let k = 0; k < c[5]; k++) { const a = aparelho(p.id); if (i === 0 && k === 1) a.status = 'reservado'; ent(1, c[6] ? 31 : 75, c[6] ? 'Compra de fornecedor' : 'Estoque inicial', a.id) }
      } else {
        const t = l => (l || []).reduce((a, x) => a + x[0], 0), ex = extra[i] || [], dif = ex.reduce((a, x) => a + x[1], 0), b = c[6] ? Math.ceil(c[5] / 2) : c[5];
        ent(t(vend[i]) + b, 75, 'Estoque inicial'); ent(t(novo[i]) + c[5] - b - dif, 31, 'Compra de fornecedor');
        ex.forEach(x => db.movs.push({ id: id(), prod: p.id, tipo: x[0], q: x[1], motivo: x[2], data: dia(x[3]) + 18.5 * H }));
      }
    });
    return db;
  };
  return { criar, CLIENTES };
})();
if (typeof module !== 'undefined') module.exports = Dados;
