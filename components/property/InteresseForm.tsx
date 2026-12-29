"use client";

import Link from "next/link";
import { useActionState } from "react";
import { enviarInteresse, type EstadoInteresse } from "@/app/(site)/imoveis/actions";

const campo =
  "w-full rounded-sm border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-brass";

export function InteresseForm({ imovelId }: { imovelId: string }) {
  const [estado, enviar, enviando] = useActionState<EstadoInteresse, FormData>(
    enviarInteresse.bind(null, imovelId),
    {}
  );

  if (estado.ok) {
    return (
      <p role="status" className="mt-5 rounded-sm bg-green-50 px-4 py-3 text-sm text-green-700">
        Recebemos seu contato! Em breve um corretor fala com você.
      </p>
    );
  }

  return (
    <form action={enviar} className="mt-5 space-y-3 border-t border-ink/10 pt-5">
      <p className="font-display text-sm font-semibold text-ink">
        Prefere que a gente ligue?
      </p>
      <input name="nome" defaultValue={estado.valores?.nome} required maxLength={120} autoComplete="name" aria-label="Nome" placeholder="Seu nome" className={campo} />
      <input name="telefone" type="tel" defaultValue={estado.valores?.telefone} required maxLength={30} autoComplete="tel" aria-label="Telefone" placeholder="Telefone com DDD" className={campo} />
      <input name="email" type="email" defaultValue={estado.valores?.email} maxLength={160} autoComplete="email" aria-label="E-mail" placeholder="E-mail (opcional)" className={campo} />
      <textarea name="mensagem" rows={2} defaultValue={estado.valores?.mensagem} maxLength={1000} aria-label="Mensagem" placeholder="Mensagem (opcional)" className={campo} />
      <input name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      {estado.erro && (
        <p role="alert" className="text-sm text-danger">
          {estado.erro}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="w-full rounded-sm bg-navy px-6 py-3 font-display text-sm font-medium text-white transition-colors hover:bg-ink disabled:opacity-50"
      >
        {enviando ? "Enviando..." : "Tenho interesse"}
      </button>
      <p className="text-center text-xs text-ink/40">
        Usamos seus dados só para falar sobre imóveis.{" "}
        <Link href="/privacidade" className="underline">
          Saiba mais
        </Link>
      </p>
    </form>
  );
}
