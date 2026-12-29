import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Lead } from "@/types/database";
import { mudarStatusLead } from "./actions";

type LeadComImovel = Lead & {
  imovel: { titulo: string; codigo: string; slug: string } | null;
};

function linkConversa(telefone: string) {
  const digitos = telefone.replace(/\D/g, "").replace(/^0+/, "");
  return `https://wa.me/${digitos.length > 11 ? digitos : `55${digitos}`}`;
}

export default async function LeadsPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leads")
    .select("*, imovel:imoveis(titulo, codigo, slug)")
    .order("created_at", { ascending: false })
    .limit(200);
  const leads = (data ?? []) as unknown as LeadComImovel[];

  return (
    <div>
      <h1 className="font-display mb-8 text-2xl font-semibold text-ink">Interessados</h1>

      {error && (
        <p className="mb-6 text-sm text-danger">
          Não foi possível carregar os contatos: {error.message}
        </p>
      )}
      {!error && leads.length === 0 && (
        <p className="text-sm text-ink/60">Nenhum contato recebido ainda.</p>
      )}

      <ul className="space-y-4">
        {leads.map((lead) => (
          <li key={lead.id} className="rounded-sm border border-ink/10 bg-white p-5 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="font-display font-semibold text-ink">{lead.nome}</p>
                {lead.telefone && (
                  <a
                    href={linkConversa(lead.telefone)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-navy underline"
                  >
                    {lead.telefone} (WhatsApp)
                  </a>
                )}
                {lead.email && <p className="text-ink/70">{lead.email}</p>}
                {lead.imovel && (
                  <Link href={`/imoveis/${lead.imovel.slug}`} className="block text-ink/70 underline">
                    {lead.imovel.codigo}: {lead.imovel.titulo}
                  </Link>
                )}
                {lead.mensagem && (
                  <p className="whitespace-pre-line pt-2 text-ink/80">{lead.mensagem}</p>
                )}
                <p className="text-xs text-ink/40">
                  {new Date(lead.created_at).toLocaleString("pt-BR", {
                    timeZone: "America/Sao_Paulo",
                  })}
                </p>
              </div>

              <form action={mudarStatusLead.bind(null, lead.id)} className="flex gap-2">
                <select
                  key={lead.status}
                  name="status"
                  defaultValue={lead.status}
                  aria-label="Situação do contato"
                  className="rounded-sm border border-ink/15 px-2 py-1.5"
                >
                  <option value="novo">Novo</option>
                  <option value="em_atendimento">Em atendimento</option>
                  <option value="convertido">Convertido</option>
                  <option value="perdido">Perdido</option>
                </select>
                <button type="submit" className="rounded-sm bg-navy px-3 py-1.5 text-white">
                  Salvar
                </button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
