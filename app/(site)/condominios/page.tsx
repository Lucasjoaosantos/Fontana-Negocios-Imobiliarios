import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CONDOMINIOS, condominioDoImovel } from "@/lib/condominios";
import { SITE_URL } from "@/lib/site";
import { getImoveisEmCondominio } from "@/services/imoveis";

export const metadata: Metadata = {
  title: "Condomínios em São Carlos",
  description:
    "Conheça os condomínios de São Carlos em que a Fontana trabalha, como Damha Golf, Faber 4 e Swiss Park, e veja os imóveis à venda em cada um.",
  alternates: { canonical: `${SITE_URL}/condominios` },
};

export default async function CondominiosPage() {
  const imoveis = await getImoveisEmCondominio();

  return (
    <div>
      <section className="blueprint-grid bg-navy py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-semibold text-white">
            Condomínios em São Carlos
          </h1>
          <p className="mt-1 text-sm text-white/60">
            Escolha um condomínio para ver a estrutura e os imóveis à venda.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 lg:px-8">
        {CONDOMINIOS.map((condominio) => {
          const doCondominio = imoveis.filter(
            (i) => condominioDoImovel(i.condominio?.nome)?.slug === condominio.slug
          );
          const disponiveis = doCondominio.filter((i) => i.status !== "vendido").length;
          const fotos = doCondominio[0]?.imagens ?? [];
          const foto = fotos.find((img) => img.capa) ?? fotos[0];

          return (
            <Link
              key={condominio.slug}
              href={`/condominios/${condominio.slug}`}
              className="group overflow-hidden rounded-sm border border-ink/10 bg-white transition-shadow hover:shadow-lg"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-navy">
                {foto && (
                  <Image
                    src={foto.url}
                    alt={`Imóvel no ${condominio.nome}`}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                )}
              </div>
              <div className="p-4">
                <p className="font-mono-data text-xs uppercase tracking-wide text-ink/50">
                  {condominio.bairro}
                </p>
                <h2 className="font-display mt-1 text-lg font-semibold text-ink">
                  {condominio.nome}
                </h2>
                <p className="mt-1 text-sm text-ink/60">
                  {disponiveis === 0
                    ? "Consulte disponibilidade"
                    : disponiveis === 1
                      ? "1 imóvel à venda"
                      : `${disponiveis} imóveis à venda`}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
