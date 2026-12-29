import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ChevronLeft, MapPin } from "lucide-react";
import { PropertyCard } from "@/components/property/PropertyCard";
import { CONDOMINIOS, condominioDoImovel } from "@/lib/condominios";
import { SITE_URL } from "@/lib/site";
import { linkWhatsapp } from "@/lib/utils";
import { getImoveisEmCondominio } from "@/services/imoveis";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const condominio = CONDOMINIOS.find((c) => c.slug === slug);
  if (!condominio) return {};

  const title = `Imóveis à venda no ${condominio.nome} em São Carlos`;
  const description = `${condominio.texto} Veja os imóveis à venda com a Fontana.`;
  const url = `${SITE_URL}/condominios/${slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", locale: "pt_BR", title, description, url },
  };
}

export default async function CondominioPage({ params }: Props) {
  const { slug } = await params;
  const condominio = CONDOMINIOS.find((c) => c.slug === slug);
  if (!condominio) notFound();

  const imoveis = (await getImoveisEmCondominio()).filter(
    (i) => condominioDoImovel(i.condominio?.nome)?.slug === slug
  );

  return (
    <div>
      <section className="blueprint-grid bg-navy py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/condominios"
            className="mb-4 inline-flex items-center gap-1.5 text-sm text-white/60 hover:text-white"
          >
            <ChevronLeft size={16} />
            Todos os condomínios
          </Link>
          <h1 className="font-display text-3xl font-semibold text-white">
            {condominio.nome}
          </h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-white/60">
            <MapPin size={15} className="text-brass-light" />
            {condominio.bairro}, São Carlos
          </p>
          <p className="mt-4 max-w-2xl text-white/80">{condominio.texto}</p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
        <section>
          <h2 className="font-display mb-6 text-2xl font-semibold text-ink">
            Imóveis no {condominio.nome}
          </h2>
          {imoveis.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {imoveis.map((imovel) => (
                <PropertyCard key={imovel.id} imovel={imovel} />
              ))}
            </div>
          ) : (
            <p className="text-ink/60">
              No momento não há imóvel anunciado aqui. Fale com a gente: podemos
              procurar para você.
            </p>
          )}
        </section>

        {condominio.lazer && (
          <section>
            <h2 className="font-display mb-4 text-2xl font-semibold text-ink">
              Estrutura do condomínio
            </h2>
            <ul className="grid gap-x-8 gap-y-3 text-ink/80 sm:grid-cols-2 lg:grid-cols-3">
              {condominio.lazer.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check size={18} className="mt-0.5 shrink-0 text-brass" />
                  {item}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="flex flex-col items-start gap-4 rounded-sm bg-navy p-6 text-white sm:flex-row sm:items-center sm:justify-between">
          <p className="font-display text-lg font-medium">
            Procurando algo no {condominio.nome}?
          </p>
          <a
            href={linkWhatsapp(
              `Olá! Procuro um imóvel no ${condominio.nome}. Pode me avisar das opções?`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-sm bg-[#25D366] px-6 py-3 font-display text-sm font-semibold text-white hover:brightness-95"
          >
            Falar no WhatsApp
          </a>
        </section>
      </div>
    </div>
  );
}
