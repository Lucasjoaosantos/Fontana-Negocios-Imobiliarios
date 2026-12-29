import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { ImovelCompleto, Operacao } from "@/types/database";

const SELECT_COMPLETO = `
  *,
  tipo:tipos_imovel(*),
  cidade:cidades(*),
  bairro:bairros(*),
  condominio:condominios(*),
  imagens(*),
  imovel_caracteristicas(caracteristica:caracteristicas(*))
`;

// Achata o retorno do Supabase (que vem com o array intermediário
// imovel_caracteristicas) para o formato ImovelCompleto usado na UI.
function normalizar(registro: any): ImovelCompleto {
  return {
    ...registro,
    imagens: (registro.imagens ?? []).sort((a: any, b: any) => a.ordem - b.ordem),
    caracteristicas: (registro.imovel_caracteristicas ?? []).map(
      (ic: any) => ic.caracteristica
    ),
  };
}

export async function getImoveisDestaque(limite = 6): Promise<ImovelCompleto[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("imoveis")
    .select(SELECT_COMPLETO)
    .eq("destaque", true)
    .in("status", ["disponivel", "reservado"])
    .order("created_at", { ascending: false })
    .limit(limite);

  if (error) {
    console.error("Erro ao buscar imóveis em destaque:", error.message);
    return [];
  }
  return (data ?? []).map(normalizar);
}

export async function getImoveisLancamentos(limite = 8): Promise<ImovelCompleto[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("imoveis")
    .select(SELECT_COMPLETO)
    .eq("destaque", false)
    .in("status", ["disponivel", "reservado"])
    .order("created_at", { ascending: false })
    .limit(limite);

  if (error) {
    console.error("Erro ao buscar imóveis para o carrossel:", error.message);
    return [];
  }
  return (data ?? []).map(normalizar);
}

export async function getImoveisRecentes(limite = 8): Promise<ImovelCompleto[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("imoveis")
    .select(SELECT_COMPLETO)
    .neq("status", "inativo")
    .order("created_at", { ascending: false })
    .limit(limite);

  if (error) {
    console.error("Erro ao buscar imóveis recentes:", error.message);
    return [];
  }
  return (data ?? []).map(normalizar);
}

export interface FiltrosImoveis {
  operacao?: Operacao;
  tipoId?: string;
  cidadeId?: string;
  bairroId?: string;
  condominioId?: string;
  ordem?: string;
  precoMin?: number;
  precoMax?: number;
  quartos?: number;
  busca?: string;
  pagina?: number;
  porPagina?: number;
}

function semAcento(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

// Busca por título, código, tipo, bairro, cidade ou condomínio, sem
// diferenciar acentos. Todas as palavras digitadas precisam aparecer.
async function buscarIds(termo: string): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("imoveis")
    .select(
      "id, titulo, codigo, slug, tipo:tipos_imovel(nome), cidade:cidades(nome), bairro:bairros(nome), condominio:condominios(nome)"
    )
    .neq("status", "inativo");

  if (error) {
    console.error("Erro na busca de imóveis:", error.message);
    return [];
  }

  const palavras = semAcento(termo).split(/[\s,]+/).filter(Boolean);
  return (data ?? [])
    .filter((imovel) => {
      const texto = semAcento(JSON.stringify({ ...imovel, id: undefined }));
      return palavras.every((palavra) => texto.includes(palavra));
    })
    .map((imovel) => imovel.id as string);
}

export async function getImoveis(filtros: FiltrosImoveis = {}) {
  const supabase = await createClient();
  const { pagina = 1, porPagina = 12 } = filtros;
  const de = (pagina - 1) * porPagina;
  const ate = de + porPagina - 1;

  let query = supabase
    .from("imoveis")
    .select(SELECT_COMPLETO, { count: "exact" })
    .neq("status", "inativo");

  // Quem busca pelo código quer aquele imóvel, seja venda ou lançamento.
  const buscaPorCodigo = /^ft\d+$/i.test(filtros.busca?.trim() ?? "");
  if (filtros.operacao && !buscaPorCodigo) {
    query = query.eq("operacao", filtros.operacao);
  }
  if (filtros.tipoId) query = query.eq("tipo_id", filtros.tipoId);
  if (filtros.cidadeId) query = query.eq("cidade_id", filtros.cidadeId);
  if (filtros.bairroId) query = query.eq("bairro_id", filtros.bairroId);
  if (filtros.condominioId) query = query.eq("condominio_id", filtros.condominioId);
  if (filtros.precoMin) query = query.gte("preco", filtros.precoMin);
  if (filtros.precoMax) query = query.lte("preco", filtros.precoMax);
  if (filtros.quartos) query = query.gte("quartos", filtros.quartos);
  if (filtros.busca?.trim()) {
    const ids = await buscarIds(filtros.busca);
    if (ids.length === 0) return { imoveis: [] as ImovelCompleto[], total: 0 };
    query = query.in("id", ids);
  }

  if (filtros.ordem === "menor-preco" || filtros.ordem === "maior-preco") {
    query = query.order("preco", {
      ascending: filtros.ordem === "menor-preco",
      nullsFirst: false,
    });
  }

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .range(de, ate);

  if (error) {
    console.error("Erro ao buscar imóveis:", error.message);
    return { imoveis: [] as ImovelCompleto[], total: 0 };
  }

  return { imoveis: (data ?? []).map(normalizar), total: count ?? 0 };
}

// cache() evita buscar o mesmo imóvel duas vezes na mesma visita
// (uma para o título/descrição da página e outra para o conteúdo).
export const getImovelPorSlug = cache(async (slug: string): Promise<ImovelCompleto | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("imoveis")
    .select(SELECT_COMPLETO)
    .eq("slug", slug)
    .neq("status", "inativo")
    .single();

  if (error || !data) return null;
  return normalizar(data);
});

export async function getImoveisParaSitemap(): Promise<
  { slug: string; updated_at: string }[]
> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("imoveis")
    .select("slug, updated_at")
    .neq("status", "inativo")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Erro ao buscar imóveis para o sitemap:", error.message);
    return [];
  }
  return data ?? [];
}

// Imóveis parecidos: mesmo bairro e mesmo tipo valem mais, depois o preço.
export async function getImoveisParecidos(
  atual: ImovelCompleto,
  limite = 3
): Promise<ImovelCompleto[]> {
  const supabase = await createClient();
  const { data: candidatos } = await supabase
    .from("imoveis")
    .select("id, bairro_id, tipo_id, preco")
    .eq("status", "disponivel")
    .neq("id", atual.id);

  const distancia = (imovel: {
    bairro_id: string | null;
    tipo_id: string;
    preco: number | null;
  }) =>
    (imovel.bairro_id === atual.bairro_id ? 0 : 1) +
    (imovel.tipo_id === atual.tipo_id ? 0 : 1) +
    (atual.preco && imovel.preco
      ? Math.min(Math.abs(imovel.preco - atual.preco) / atual.preco, 1)
      : 1);

  const ids = (candidatos ?? [])
    .sort((a, b) => distancia(a) - distancia(b))
    .slice(0, limite)
    .map((imovel) => imovel.id as string);
  if (ids.length === 0) return [];

  const { data } = await supabase.from("imoveis").select(SELECT_COMPLETO).in("id", ids);
  return (data ?? [])
    .map(normalizar)
    .sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}

// Só os bairros e condomínios que têm imóvel no site.
export async function getOpcoesDeLocal() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("imoveis")
    .select("bairro:bairros(id, nome), condominio:condominios(id, nome)")
    .neq("status", "inativo");

  type Opcao = { id: string; nome: string };
  const linhas = (data ?? []) as unknown as {
    bairro: Opcao | null;
    condominio: Opcao | null;
  }[];
  const unicos = (opcoes: (Opcao | null)[]) =>
    [...new Map(opcoes.flatMap((o) => (o ? [[o.id, o] as const] : []))).values()].sort(
      (a, b) => a.nome.localeCompare(b.nome, "pt-BR")
    );

  return {
    bairros: unicos(linhas.map((l) => l.bairro)),
    condominios: unicos(linhas.map((l) => l.condominio)),
  };
}

// Imóveis que ficam em condomínio, com os vendidos por último.
export async function getImoveisEmCondominio(): Promise<ImovelCompleto[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("imoveis")
    .select(SELECT_COMPLETO)
    .not("condominio_id", "is", null)
    .neq("status", "inativo")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Erro ao buscar imóveis em condomínio:", error.message);
    return [];
  }
  return (data ?? [])
    .map(normalizar)
    .sort((a, b) => Number(a.status === "vendido") - Number(b.status === "vendido"));
}

export async function getCidades() {
  const supabase = await createClient();
  const { data } = await supabase.from("cidades").select("*").order("nome");
  return data ?? [];
}

export async function getBairrosPorCidade(cidadeId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("bairros")
    .select("*")
    .eq("cidade_id", cidadeId)
    .order("nome");
  return data ?? [];
}

export async function getTiposImovel() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("tipos_imovel")
    .select("*")
    .order("ordem");
  return data ?? [];
}
