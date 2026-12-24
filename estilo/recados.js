// Página de Recados: busca os aprovados e envia os novos. Os textos entram sempre como texto, nunca como HTML.
(() => {
  const form = document.getElementById("form-recado");
  const lista = document.getElementById("lista-recados");
  const aviso = document.getElementById("aviso-recado");
  const url = form.dataset.url;

  const criar = (marca, classe, texto) => {
    const e = document.createElement(marca);
    if (classe) e.className = classe;
    e.textContent = texto;
    return e;
  };

  fetch(url).then((r) => r.json()).then(({ recados }) => {
    lista.textContent = "";
    if (!recados.length) lista.append(criar("p", "nota", "Ainda não há recados. O primeiro pode ser o seu."));
    for (const r of recados) {
      const caixa = criar("article", "recado", "");
      const topo = criar("h3", "", r.nome);
      topo.append(criar("small", "", new Date(r.data).toLocaleDateString("pt-BR")));
      caixa.append(topo, criar("p", "", r.texto));
      if (r.resposta) caixa.append(criar("p", "resposta", "Resposta: " + r.resposta));
      lista.append(caixa);
    }
  }).catch(() => { lista.textContent = "Não deu para carregar os recados agora."; });

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const botao = form.querySelector("button");
    botao.disabled = true;
    aviso.textContent = "Enviando…";
    try {
      const resposta = await fetch(url, { method: "POST", body: new URLSearchParams(new FormData(form)) });
      const { ok, erro } = await resposta.json();
      if (ok) form.reset();
      aviso.textContent = ok ? "Recado enviado. Ele aparece aqui depois de aprovado." : erro;
    } catch {
      aviso.textContent = "Não deu para enviar. Tente de novo daqui a pouco.";
    }
    botao.disabled = false;
  });
})();
