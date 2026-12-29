"use server";

import { after } from "next/server";
import { avisarNovoInteressado } from "@/lib/avisoEmail";
import { createClient } from "@/lib/supabase/server";

export interface EstadoInteresse {
  ok?: boolean;
  erro?: string;
  // Devolvidos quando há erro, para a pessoa não digitar tudo de novo.
  valores?: Record<"nome" | "telefone" | "email" | "mensagem", string>;
}

const texto = (dados: FormData, campo: string, limite: number) =>
  String(dados.get(campo) ?? "").trim().slice(0, limite);

export async function enviarInteresse(
  imovelId: string,
  _anterior: EstadoInteresse,
  dados: FormData
): Promise<EstadoInteresse> {
  // Campo escondido: gente não vê, robô preenche.
  if (texto(dados, "site", 100)) return { ok: true };

  const nome = texto(dados, "nome", 120);
  const telefone = texto(dados, "telefone", 30);
  const email = texto(dados, "email", 160);
  const mensagem = texto(dados, "mensagem", 1000);
  const digitos = telefone.replace(/\D/g, "").length;

  const valores = { nome, telefone, email, mensagem };

  if (nome.length < 2) return { erro: "Informe seu nome.", valores };
  if (digitos < 10 || digitos > 13) {
    return { erro: "Informe um telefone com DDD.", valores };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("leads").insert({
    nome,
    telefone,
    email: email || null,
    mensagem: mensagem || null,
    imovel_id: imovelId,
    origem: "site",
    status: "novo",
  });

  if (error) {
    console.error("Erro ao salvar interesse:", error.message);
    return { erro: "Não foi possível enviar. Tente pelo WhatsApp.", valores };
  }

  const { data: imovel } = await supabase
    .from("imoveis")
    .select("codigo, titulo")
    .eq("id", imovelId)
    .maybeSingle();

  // Envia depois de responder, para o cliente não ficar esperando.
  after(() =>
    avisarNovoInteressado({
      ...valores,
      imovel: imovel ? `${imovel.codigo} - ${imovel.titulo}` : "não identificado",
    })
  );
  return { ok: true };
}
