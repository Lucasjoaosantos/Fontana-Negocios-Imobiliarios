import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, BedDouble, BedSingle, Bath, Car, Ruler, Home, MapPin } from "lucide-react";
import { getImovelPorSlug, getImoveisParecidos } from "@/services/imoveis";
import { metadataDoImovel } from "@/lib/seo";
import { condominioDoImovel } from "@/lib/condominios";
import { PropertyGallery } from "@/components/property/PropertyGallery";
import { PropertyCard } from "@/components/property/PropertyCard";
import { InteresseForm } from "@/components/property/InteresseForm";
import { Badge } from "@/components/ui/Badge";
import { formatarPreco, rotuloOperacao, linkWhatsapp } from "@/lib/utils";
import ShareImovelButton from "@/components/ShareImovelButton";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const imovel = await getImovelPorSlug(slug);
  return imovel ? metadataDoImovel(imovel) : {};
}

export default async function ImovelDetalhePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const imovel = await getImovelPorSlug(slug);

  if (!imovel) notFound();

  const parecidos = await getImoveisParecidos(imovel);

  const vendido = imovel.status === "vendido";
  const paginaCondominio = condominioDoImovel(imovel.condominio?.nome);

  const mensagemWhatsapp = vendido
    ? `Olá! Vi que o imóvel "${imovel.titulo}" (código ${imovel.codigo}) foi vendido. Procuro algo parecido.`
    : `Olá! Estou interessado no imóvel "${imovel.titulo}" (código ${imovel.codigo}) e gostaria de mais informações.`;

  const specs = [
    imovel.area_total ? { icon: Ruler, valor: `${imovel.area_total}m²`, label: "Área Terreno" } : null,
    imovel.area_construida ? { icon: Home, valor: `${imovel.area_construida}m²`, label: "Área Construída" } : null,
    imovel.quartos ? { icon: BedDouble, valor: imovel.quartos, label: "Quartos" } : null,
    imovel.suites ? { icon: BedSingle, valor: imovel.suites, label: "Suítes" } : null,
    imovel.banheiros ? { icon: Bath, valor: imovel.banheiros, label: "Banheiros" } : null,
    imovel.vagas ? { icon: Car, valor: imovel.vagas, label: "Vagas" } : null,
  ].filter(Boolean) as { icon: typeof Ruler; valor: string | number; label: string }[];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/imoveis"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink/60 hover:text-ink"
      >
        <ChevronLeft size={16} />
        Voltar para imóveis
      </Link>

      <div className="grid gap-10 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PropertyGallery imagens={imovel.imagens} titulo={imovel.titulo} />

          <div className="mt-8">
            <div className="flex flex-wrap items-center gap-2">
              {vendido ? (
                <Badge tone="ink">Vendido</Badge>
              ) : (
                <Badge tone="navy">{rotuloOperacao(imovel.operacao)}</Badge>
              )}
              {imovel.status === "reservado" && <Badge tone="brass">Reservado</Badge>}
              {imovel.status === "disponivel" && imovel.destaque && <Badge tone="brass">Destaque</Badge>}
              <span className="font-mono-data text-xs text-ink/40">{imovel.codigo}</span>
            </div>

            <h1 className="font-display mt-3 text-2xl font-semibold text-ink sm:text-3xl">
              {imovel.titulo}
            </h1>

            {(imovel.bairro || imovel.cidade) && (
              <p className="mt-2 flex items-center gap-1.5 text-sm text-ink/60">
                <MapPin size={15} className="text-brass" />
                {[imovel.bairro?.nome, imovel.cidade?.nome].filter(Boolean).join(", ")}
                {imovel.condominio && " — "}
                {paginaCondominio ? (
                  <Link
                    href={`/condominios/${paginaCondominio.slug}`}
                    className="underline underline-offset-2 hover:text-ink"
                  >
                    {imovel.condominio?.nome}
                  </Link>
                ) : (
                  imovel.condominio?.nome
                )}
              </p>
            )}

            {specs.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-6 border-y border-ink/10 py-5">
                {specs.map(({ icon: Icon, valor, label }) => (
                  <div key={label} className="flex items-center gap-2.5">
                    <Icon size={20} className="text-brass" />
                    <div>
                      <p className="font-display text-sm font-semibold text-ink">{valor}</p>
                      <p className="text-xs text-ink/50">{label}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {imovel.descricao && (
              <div className="mt-6">
                <h2 className="font-display mb-2 text-sm font-semibold uppercase tracking-wide text-ink/60">
                  Descrição
                </h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink/80">
                  {imovel.descricao}
                </p>
              </div>
            )}

            {imovel.caracteristicas.length > 0 && (
              <div className="mt-6">
                <h2 className="font-display mb-3 text-sm font-semibold uppercase tracking-wide text-ink/60">
                  Características
                </h2>
                <div className="flex flex-wrap gap-2">
                  {imovel.caracteristicas.map((c) => (
                    <span
                      key={c.id}
                      className="rounded-full border border-ink/15 px-3 py-1.5 text-xs text-ink/70"
                    >
                      {c.nome}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {imovel.endereco && (
              <div className="mt-6">
                <h2 className="font-display mb-2 text-sm font-semibold uppercase tracking-wide text-ink/60">
                  Endereço
                </h2>
                <p className="text-sm text-ink/70">{imovel.endereco}</p>
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="sticky top-24 rounded-sm border border-ink/10 bg-white p-6 shadow-sm">
            <p className="font-display text-2xl font-semibold text-navy">
              {vendido ? "Vendido" : formatarPreco(imovel.preco)}
            </p>
            {imovel.status === "reservado" && (
              <p className="mt-1 text-sm text-ink/60">
                Reservado no momento. Fale com a gente para entrar na lista de espera.
              </p>
            )}
            {vendido && (
              <p className="mt-1 text-sm text-ink/60">
                Este já foi. Podemos procurar um parecido para você.
              </p>
            )}

            {(imovel.valor_condominio || imovel.valor_iptu) && (
              <div className="mt-2 space-y-1 text-sm text-ink/60">
                {imovel.valor_condominio ? (
                  <p>Condomínio: {formatarPreco(imovel.valor_condominio)}</p>
                ) : null}
                {imovel.valor_iptu ? (
                  <p>IPTU: {formatarPreco(imovel.valor_iptu)}</p>
                ) : null}
              </div>
            )}

            <a
              href={linkWhatsapp(mensagemWhatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 flex w-full items-center justify-center rounded-sm bg-[#25D366] px-6 py-3.5 font-display text-sm font-semibold text-white transition-colors hover:brightness-95"
            >
              {vendido ? "Quero um parecido" : "Falar no WhatsApp"}
            </a>

            <p className="mt-3 text-center text-xs text-ink/40">
              Fale direto com um corretor sobre este imóvel específico.
            </p>

            <InteresseForm imovelId={imovel.id} />

            <div className="mt-4 flex justify-center border-t border-ink/10 pt-4">
              <ShareImovelButton
                titulo={imovel.titulo}
                slug={imovel.slug}
                preco={imovel.preco ?? undefined}
              />
            </div>
          </div>
        </div>
      </div>

      {parecidos.length > 0 && (
        <section className="mt-16 border-t border-ink/10 pt-10">
          <h2 className="font-display mb-6 text-2xl font-semibold text-ink">
            Imóveis parecidos
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {parecidos.map((parecido) => (
              <PropertyCard key={parecido.id} imovel={parecido} />
            ))}
          </div>
        </section>
      )}

      {/* Celular: preço e WhatsApp sempre à mão, sem cobrir o rodapé */}
      <div className="sticky bottom-0 z-30 -mx-4 mt-10 flex items-center justify-between gap-4 border-t border-ink/10 bg-white px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.08)] sm:-mx-6 sm:px-6 lg:hidden">
        <p className="font-display text-lg font-semibold text-navy">
          {vendido ? "Vendido" : formatarPreco(imovel.preco)}
        </p>
        <a
          href={linkWhatsapp(mensagemWhatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-sm bg-[#25D366] px-5 py-3 font-display text-sm font-semibold text-white"
        >
          {vendido ? "Quero um parecido" : "Falar no WhatsApp"}
        </a>
      </div>
    </div>
  );
}
