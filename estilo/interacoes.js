if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('abriu');
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.20 });

  document.querySelectorAll('[data-abre]').forEach((panel) => {
    if (panel.getBoundingClientRect().top >= innerHeight) observer.observe(panel);
  });
}

document.querySelectorAll('.comparar input').forEach((barra) => {
  const mover = () => barra.parentElement.style.setProperty('--corte', barra.value + '%');
  barra.addEventListener('input', mover);
  mover();
});

const filtros = document.getElementById('filtros');
if (filtros) {
  const busca = filtros.querySelector('input');
  const botoes = [...filtros.querySelectorAll('button')];
  const achados = document.querySelector('.achados');
  const limpar = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const versoes = [...document.querySelectorAll('.lista-versoes .versao')].map((v) => ({
    v, nome: limpar(v.querySelector('h2').textContent),
    itens: [...v.querySelectorAll('li')].map((li) => ({ li, texto: limpar(li.querySelector('p').textContent) })),
  }));
  const aplicar = () => {
    const termo = limpar(busca.value.trim());
    const tipo = botoes.find((b) => b.getAttribute('aria-pressed') === 'true').dataset.filtro;
    let total = 0;
    for (const { v, nome, itens } of versoes) {
      let visiveis = 0;
      for (const { li, texto } of itens) {
        li.hidden = !((!tipo || li.dataset.tipo === tipo) && (!termo || texto.includes(termo) || nome.includes(termo)));
        visiveis += !li.hidden;
      }
      v.hidden = !visiveis;
      total += visiveis;
    }
    achados.hidden = !termo && !tipo;
    achados.textContent = total ? `${total} ${total === 1 ? 'mudança encontrada' : 'mudanças encontradas'}` : 'Nada encontrado. Tente outra palavra.';
  };
  busca.addEventListener('input', aplicar);
  botoes.forEach((b) => b.addEventListener('click', () => {
    botoes.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    aplicar();
  }));
}

// Árvore de evolução: escolher um Digimon acende de onde ele vem e até onde chega
const arvore = document.getElementById('arvore');
if (arvore) {
  const rotas = JSON.parse(document.getElementById('rotas').textContent);
  const painel = document.getElementById('painel');
  const svg = arvore.querySelector('svg');
  const nos = Object.fromEntries([...arvore.querySelectorAll('.galho')].map((g) => [g.dataset.id, g]));
  const origens = {};
  const linhas = [];
  for (const [de, r] of Object.entries(rotas)) {
    for (const para of r.p) {
      (origens[para] ||= []).push(de);
      const caminho = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      svg.append(caminho);
      linhas.push({ de, para: String(para), caminho });
    }
  }
  const desenhar = () => {
    const base = arvore.getBoundingClientRect();
    const caixas = Object.fromEntries(Object.entries(nos).map(([i, g]) => [i, g.getBoundingClientRect()]));
    for (const { de, para, caminho } of linhas) {
      const a = caixas[de], b = caixas[para];
      const x1 = a.right - base.left, y1 = a.top + a.height / 2 - base.top, x2 = b.left - base.left, y2 = b.top + b.height / 2 - base.top;
      const m = Math.max(18, (x2 - x1) / 2);
      caminho.setAttribute('d', `M${x1} ${y1}C${x1 + m} ${y1} ${x2 - m} ${y2} ${x2} ${y2}`);
    }
  };
  const percorrer = (inicio, vizinhos) => {
    const vistos = new Set([inicio]), fila = [inicio];
    while (fila.length) for (const v of vizinhos(fila.pop())) if (!vistos.has(String(v))) { vistos.add(String(v)); fila.push(String(v)); }
    return vistos;
  };
  const limparArvore = () => {
    arvore.classList.remove('acesa');
    Object.values(nos).forEach((g) => g.classList.remove('ligado', 'escolhido'));
    linhas.forEach(({ caminho }) => caminho.removeAttribute('class'));
    painel.hidden = true;
  };
  const escolher = (id) => {
    limparArvore();
    const antes = percorrer(id, (i) => origens[i] || []), depois = percorrer(id, (i) => rotas[i].p);
    arvore.classList.add('acesa');
    for (const i of [...antes, ...depois]) nos[i].classList.add('ligado');
    nos[id].classList.add('escolhido');
    for (const { de, para, caminho } of linhas) {
      if (antes.has(de) && antes.has(para)) caminho.setAttribute('class', 'antes');
      else if (depois.has(de) && depois.has(para)) caminho.setAttribute('class', 'depois');
    }
    const nomes = (l) => l.map((i) => rotas[i].n).join(', ');
    const texto = (classe, rotulo, valor) => { const p = document.createElement('p'), s = document.createElement('span'); s.className = classe; s.textContent = rotulo + ' '; p.append(s, valor); return p; };
    const nome = document.createElement('b'); nome.textContent = rotas[id].n;
    const ficha = document.createElement('a'); ficha.href = rotas[id].u; ficha.textContent = 'Abrir a ficha →';
    const fechar = document.createElement('button'); fechar.type = 'button'; fechar.textContent = 'Mostrar tudo'; fechar.addEventListener('click', limparArvore);
    painel.replaceChildren(nome, texto('vem', 'Vem de:', nomes(origens[id] || []) || 'um ovo'), texto('vira', 'Vira:', nomes(rotas[id].p) || 'fim da linha'), ficha, fechar);
    painel.hidden = false;
  };
  arvore.addEventListener('click', (e) => {
    const g = e.target.closest('.galho');
    if (!g || e.ctrlKey || e.metaKey || e.shiftKey || g.classList.contains('escolhido')) return; // segundo clique abre a ficha
    e.preventDefault();
    escolher(g.dataset.id);
  });
  const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  document.querySelector('#busca-arvore input').addEventListener('input', (e) => {
    const termo = semAcento(e.target.value);
    const achado = termo.length > 1 && Object.keys(rotas).find((i) => semAcento(rotas[i].n).startsWith(termo));
    if (achado) { escolher(achado); nos[achado].scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' }); } else limparArvore();
  });
  desenhar();
  addEventListener('resize', desenhar);
  addEventListener('load', desenhar);
  document.fonts?.ready.then(desenhar);
  const pedido = Object.keys(rotas).find((i) => rotas[i].u.endsWith(`/${location.hash.slice(1)}.html`));
  if (pedido) escolher(pedido);
}

// Total de visitas no rodapé (GoatCounter). Fica escondido se o contador não responder.
fetch("https://renascer-dw.goatcounter.com/counter/TOTAL.json")
  .then((r) => (r.ok ? r.json() : Promise.reject()))
  .then(({ count }) => {
    const e = document.getElementById("visitas");
    e.textContent = `${count} visitas`;
    e.hidden = false;
  })
  .catch(() => {});
