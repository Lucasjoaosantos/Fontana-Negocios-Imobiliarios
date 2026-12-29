import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import { linkWhatsapp, TELEFONE_EXIBICAO } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Política de privacidade",
  description: "Como a Fontana Negócios Imobiliários usa os dados enviados pelo site.",
  alternates: { canonical: `${SITE_URL}/privacidade` },
};

const secoes = [
  {
    titulo: "Quem é responsável",
    texto:
      "A Fontana Negócios Imobiliários, CRECI SP 274725-F, em São Carlos, SP, é responsável pelos dados enviados por este site.",
  },
  {
    titulo: "Quais dados recebemos",
    texto:
      "No formulário de interesse, recebemos seu nome, telefone, e-mail e mensagem (os dois últimos são opcionais) e o imóvel que você estava vendo. Se você nos chamar no WhatsApp, a conversa acontece no próprio aplicativo, que tem sua própria política. Os serviços que mantêm o site no ar também registram dados técnicos do acesso, como o endereço IP.",
  },
  {
    titulo: "Para que usamos",
    texto:
      "Usamos seus dados para responder ao seu contato, tirar dúvidas, marcar visitas e apresentar imóveis parecidos com o que você procura. Não vendemos seus dados.",
  },
  {
    titulo: "Com quem compartilhamos",
    texto:
      "Os dados ficam guardados em serviços contratados para o site funcionar: a Vercel, que hospeda as páginas, e a Supabase, que guarda o banco de dados. Eles podem ficar em servidores fora do Brasil. Se houver negociação, dados podem ser enviados ao proprietário, ao cartório ou ao banco, conforme cada etapa exigir.",
  },
  {
    titulo: "Por quanto tempo guardamos",
    texto:
      "Guardamos os dados enquanto forem úteis para o seu atendimento ou enquanto a lei exigir. Você pode pedir a exclusão antes disso.",
  },
  {
    titulo: "Seus direitos",
    texto:
      "Pela Lei Geral de Proteção de Dados (LGPD), você pode pedir para saber quais dados temos sobre você, corrigir, excluir ou retirar sua autorização.",
  },
];

export default function PrivacidadePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-semibold text-ink">
        Política de privacidade
      </h1>
      <p className="mt-2 text-sm text-ink/50">Atualizada em 29 de dezembro de 2026.</p>

      {secoes.map(({ titulo, texto }) => (
        <section key={titulo} className="mt-8">
          <h2 className="font-display text-lg font-semibold text-ink">{titulo}</h2>
          <p className="mt-2 leading-relaxed text-ink/80">{texto}</p>
        </section>
      ))}

      <section className="mt-8">
        <h2 className="font-display text-lg font-semibold text-ink">Fale com a gente</h2>
        <p className="mt-2 leading-relaxed text-ink/80">
          Para qualquer pedido sobre seus dados, chame no WhatsApp{" "}
          <a
            href={linkWhatsapp("Olá! Quero falar sobre os meus dados no site.")}
            target="_blank"
            rel="noopener noreferrer"
            className="text-navy underline"
          >
            {TELEFONE_EXIBICAO}
          </a>
          .
        </p>
      </section>
    </div>
  );
}
