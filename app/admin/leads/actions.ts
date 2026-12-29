"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { StatusLead } from "@/types/database";

const STATUS: StatusLead[] = ["novo", "em_atendimento", "convertido", "perdido"];

export async function mudarStatusLead(id: string, dados: FormData) {
  const status = dados.get("status") as StatusLead;
  if (!STATUS.includes(status)) return;

  const supabase = await createClient();
  const { error } = await supabase.from("leads").update({ status }).eq("id", id);
  if (error) throw new Error(`Erro ao atualizar contato: ${error.message}`);

  revalidatePath("/admin/leads");
  revalidatePath("/admin");
}
