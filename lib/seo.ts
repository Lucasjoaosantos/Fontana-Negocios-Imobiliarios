import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import type { ImovelCompleto } from "@/types/database";

const NOME_SITE = "Fontana Negócios Imobiliários";
const LIMITE_DESCRICAO = 160;

function limpar(texto: string | null | undefined) {
  return (texto ?? "")
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cortar(texto: string, limite: number) {
  if (texto.length <= limite) return texto;
  const parte = texto.slice(0, limite - 1);
  return `${parte.slice(0, parte.lastIndexOf(" ")).replace(/[\s,.;:|–—-]+$/, "")}…`;
}

function plural(n: number, um: string, varios: string) {
  return n > 0 ? `${n} ${n === 1 ? um : varios}` : null;
}

function area(valor: number | null) {
  return valor ? `${valor.toLocaleString("pt-BR")} m²` : null;
}

// Título, descrição e foto de cada imóvel para o Google e para a prévia
// do link no WhatsApp e nas redes sociais.
export function metadataDoImovel(imovel: ImovelCompleto): Metadata {
  const nome = limpar(imovel.titulo);
  const cidade = limpar(imovel.cidade?.nome);
  const bairro = limpar(imovel.bairro?.nome);

  const temCidade = !cidade || nome.toLowerCase().includes(cidade.toLowerCase());
  const titulo = temCidade ? nome : `${nome} em ${cidade}`;

  const construida = area(imovel.area_construida);
  const terreno = area(imovel.area_total);
  const dados = [
    plural(imovel.quartos, "quarto", "quartos"),
    plural(imovel.vagas, "vaga", "vagas"),
    construida ? `${construida} construídos` : null,
    // Em apartamento a área total é igual à construída: não é terreno.
    !construida
      ? terreno
      : (imovel.area_total ?? 0) > (imovel.area_construida ?? 0)
        ? `terreno de ${terreno}`
        : null,
  ].filter(Boolean);
  const local = [bairro, cidade].filter(Boolean).join(", ");
  const resumo = [local, dados.join(", "), limpar(imovel.descricao)]
    .filter(Boolean)
    .join(". ");
  const descricao = cortar(resumo || titulo, LIMITE_DESCRICAO);

  const url = `${SITE_URL}/imoveis/${imovel.slug}`;
  const capa = imovel.imagens.find((i) => i.capa) ?? imovel.imagens[0];
  // Passa pelo otimizador do Next para a foto ficar leve na prévia do link.
  const images = capa
    ? [
        {
          url: `${SITE_URL}/_next/image?url=${encodeURIComponent(capa.url)}&w=1200&q=75`,
          alt: titulo,
        },
      ]
    : undefined;

  return {
    title: titulo,
    description: descricao,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: NOME_SITE,
      title: titulo,
      description: descricao,
      url,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: titulo,
      description: descricao,
      images,
    },
  };
}
