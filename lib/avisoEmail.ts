// Aviso por e-mail de novo interessado, enviado pelo Resend.
// Precisa de RESEND_API_KEY e EMAIL_AVISOS na Vercel. Sem elas, não faz nada.
interface Aviso {
  nome: string;
  telefone: string;
  email: string;
  mensagem: string;
  imovel: string;
}

export async function avisarNovoInteressado(aviso: Aviso) {
  const chave = process.env.RESEND_API_KEY;
  const para = process.env.EMAIL_AVISOS;
  if (!chave || !para) return;

  const digitos = aviso.telefone.replace(/\D/g, "").replace(/^0+/, "");
  const whatsapp = digitos.length > 11 ? digitos : `55${digitos}`;
  const linhas = [
    `Nome: ${aviso.nome}`,
    `Telefone: ${aviso.telefone}`,
    ...(aviso.email ? [`E-mail: ${aviso.email}`] : []),
    `Imóvel: ${aviso.imovel}`,
    ...(aviso.mensagem ? [`Mensagem: ${aviso.mensagem}`] : []),
    "",
    `Chamar no WhatsApp: https://wa.me/${whatsapp}`,
  ];

  try {
    const resposta = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${chave}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_REMETENTE ?? "Site Fontana <onboarding@resend.dev>",
        to: para.split(",").map((endereco) => endereco.trim()),
        subject: `Novo interessado: ${aviso.nome.replace(/\s+/g, " ")}`,
        text: linhas.join("\n"),
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!resposta.ok) {
      console.error("Erro ao enviar aviso por e-mail:", resposta.status, await resposta.text());
    }
  } catch (erro) {
    // O contato já está salvo no painel: falha no e-mail não atrapalha o cliente.
    console.error("Erro ao enviar aviso por e-mail:", erro);
  }
}
