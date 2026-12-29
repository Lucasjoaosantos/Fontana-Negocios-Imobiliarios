"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { GripVertical, Star, Trash2, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { definirCapa, excluirImagem, reordenarImagens } from "@/app/admin/imoveis/actions";
import { aplicarMarcaDagua } from "@/features/admin/lib/watermark";

interface Imagem {
  id: string;
  url: string;
  path: string;
  capa: boolean;
  ordem?: number;
}

const ordenar = (lista: Imagem[]) =>
  [...lista].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));

// Estado interno do arraste (não precisa causar re-render)
interface Arraste {
  id: string;
  pointerId: number;
  tipo: string; // "mouse" | "touch" | "pen"
  inicioX: number;
  inicioY: number;
  ativo: boolean;
  timer: ReturnType<typeof setTimeout> | null;
  idsAntes: string[];
  remover: () => void; // tira os listeners da janela
}

export function PhotoManager({
  imovelId,
  imagens,
}: {
  imovelId: string;
  imagens: Imagem[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Lista local na ordem atual (muda na hora ao arrastar, depois salva no banco)
  const [fotos, setFotos] = useState<Imagem[]>(() => ordenar(imagens));
  const fotosRef = useRef(fotos);
  useEffect(() => {
    fotosRef.current = fotos;
  }, [fotos]);

  const [arrastandoId, setArrastandoId] = useState<string | null>(null);
  const [salvandoOrdem, setSalvandoOrdem] = useState(false);
  const arrasteRef = useRef<Arraste | null>(null);

  // Quando a página recarrega (upload, exclusão, capa), sincroniza com o banco
  const [imagensAnteriores, setImagensAnteriores] = useState(imagens);
  if (imagens !== imagensAnteriores) {
    setImagensAnteriores(imagens);
    setFotos(ordenar(imagens));
  }

  // No celular, depois que o arraste começa, impede a página de rolar
  useEffect(() => {
    function bloquearRolagem(e: TouchEvent) {
      if (arrasteRef.current?.ativo) e.preventDefault();
    }
    window.addEventListener("touchmove", bloquearRolagem, { passive: false });
    return () => window.removeEventListener("touchmove", bloquearRolagem);
  }, []);

  function ativarArraste() {
    const a = arrasteRef.current;
    if (!a || a.ativo) return;
    a.ativo = true;
    setArrastandoId(a.id);
    if (a.tipo !== "mouse" && "vibrate" in navigator) navigator.vibrate?.(30);
  }

  function limparArraste() {
    const a = arrasteRef.current;
    if (a?.timer) clearTimeout(a.timer);
    a?.remover();
    arrasteRef.current = null;
    setArrastandoId(null);
  }

  function onPointerDown(e: React.PointerEvent, id: string) {
    if (e.button !== 0 || salvandoOrdem) return;
    // Clique nos botões (capa / excluir) não inicia arraste
    if ((e.target as HTMLElement).closest("button")) return;

    const a: Arraste = {
      id,
      pointerId: e.pointerId,
      tipo: e.pointerType,
      inicioX: e.clientX,
      inicioY: e.clientY,
      ativo: false,
      timer: null,
      idsAntes: fotosRef.current.map((f) => f.id),
      remover: () => {
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerCancel);
      },
    };
    // Celular: segura a foto por um instante para começar a arrastar
    if (e.pointerType !== "mouse") a.timer = setTimeout(ativarArraste, 250);
    arrasteRef.current = a;

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
  }

  function onPointerMove(e: PointerEvent) {
    const a = arrasteRef.current;
    if (!a || e.pointerId !== a.pointerId) return;

    if (!a.ativo) {
      const distancia = Math.hypot(e.clientX - a.inicioX, e.clientY - a.inicioY);
      if (distancia < 8) return;
      if (a.tipo === "mouse") {
        ativarArraste(); // mouse: começa a arrastar depois de mover 8px
      } else {
        limparArraste(); // celular: mexeu antes do tempo = está rolando a página
        return;
      }
    }

    e.preventDefault();
    // Descobre sobre qual foto o mouse/dedo está e troca de lugar na hora
    const alvo = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>("[data-foto-id]");
    const alvoId = alvo?.dataset.fotoId;
    if (!alvoId || alvoId === a.id) return;

    setFotos((atual) => {
      const de = atual.findIndex((f) => f.id === a.id);
      const para = atual.findIndex((f) => f.id === alvoId);
      if (de < 0 || para < 0) return atual;
      const nova = [...atual];
      const [movida] = nova.splice(de, 1);
      nova.splice(para, 0, movida);
      return nova;
    });
  }

  async function onPointerUp(e: PointerEvent) {
    const a = arrasteRef.current;
    if (!a || e.pointerId !== a.pointerId) return;
    const estavaAtivo = a.ativo;
    const idsAntes = a.idsAntes;
    limparArraste();
    if (!estavaAtivo) return;

    const idsDepois = fotosRef.current.map((f) => f.id);
    if (idsDepois.join() === idsAntes.join()) return; // nada mudou

    setErro(null);
    setSalvandoOrdem(true);
    try {
      await reordenarImagens(imovelId, idsDepois);
      setFotos((atual) => atual.map((f, i) => ({ ...f, ordem: i })));
    } catch (err) {
      // volta como estava se der erro
      setFotos((atual) =>
        idsAntes.map((id) => atual.find((f) => f.id === id)).filter(Boolean) as Imagem[]
      );
      setErro(err instanceof Error ? err.message : "Erro ao salvar a ordem das fotos.");
    } finally {
      setSalvandoOrdem(false);
    }
  }

  function onPointerCancel() {
    const a = arrasteRef.current;
    if (!a) return;
    const idsAntes = a.idsAntes;
    const estavaAtivo = a.ativo;
    limparArraste();
    if (estavaAtivo) {
      setFotos((atual) =>
        idsAntes.map((id) => atual.find((f) => f.id === id)).filter(Boolean) as Imagem[]
      );
    }
  }

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setErro(null);
    setEnviando(true);
    const supabase = createClient();

    // Fotos novas entram sempre no fim da sequência
    const proximaOrdem = fotos.reduce((max, f) => Math.max(max, f.ordem ?? 0), -1) + 1;

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ext = file.name.split(".").pop();
        const path = `${imovelId}/${Date.now()}-${i}.${ext}`;

        const arquivoComMarca = await aplicarMarcaDagua(file);

        const { error: uploadError } = await supabase.storage
          .from("imoveis")
          .upload(path, arquivoComMarca, { upsert: false });
        if (uploadError) throw uploadError;

        const {
          data: { publicUrl },
        } = supabase.storage.from("imoveis").getPublicUrl(path);

        const { error: insertError } = await supabase.from("imagens").insert({
          imovel_id: imovelId,
          url: publicUrl,
          path,
          ordem: proximaOrdem + i,
          capa: fotos.length === 0 && i === 0,
        });
        if (insertError) throw insertError;
      }
      router.refresh();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao enviar foto.");
    } finally {
      setEnviando(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-sm border-2 border-dashed border-ink/20 bg-paper-dim/50 px-4 py-10 text-center transition-colors hover:border-brass"
      >
        <Upload size={22} className="text-brass" />
        <p className="text-sm text-ink/70">
          {enviando ? "Enviando fotos..." : "Clique ou arraste as fotos aqui"}
        </p>
        <p className="text-xs text-ink/40">JPG, PNG ou WEBP — várias de uma vez</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {erro && <p className="mt-3 text-sm text-danger">{erro}</p>}

      {fotos.length > 0 && (
        <>
          <p className="mt-5 text-xs text-ink/50">
            {salvandoOrdem
              ? "Salvando nova ordem..."
              : "Arraste as fotos para mudar a sequência em que aparecem no site."}
          </p>

          <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {fotos.map((img, index) => {
              const arrastando = arrastandoId === img.id;
              return (
                <div
                  key={img.id}
                  data-foto-id={img.id}
                  onPointerDown={(e) => onPointerDown(e, img.id)}
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                  style={{ WebkitTouchCallout: "none" }}
                  className={`group relative aspect-square select-none overflow-hidden rounded-sm border transition-transform duration-150 ${
                    arrastando
                      ? "z-20 scale-105 cursor-grabbing border-2 border-brass opacity-80 shadow-2xl"
                      : "cursor-grab border-ink/10"
                  }`}
                >
                  <Image
                    src={img.url}
                    alt=""
                    fill
                    draggable={false}
                    className="pointer-events-none object-cover"
                    sizes="200px"
                  />

                  {/* Número da sequência no canto superior */}
                  <span className="absolute left-2 top-2 z-10 flex h-7 min-w-7 items-center justify-center rounded-full bg-ink/80 px-2 text-xs font-bold text-white shadow-md">
                    {index + 1}
                  </span>

                  {img.capa && (
                    <span className="absolute right-2 top-2 z-10 rounded-sm bg-brass px-2 py-0.5 text-[10px] font-medium text-white">
                      Capa
                    </span>
                  )}

                  <GripVertical
                    size={18}
                    className="absolute bottom-2 right-2 z-10 text-white opacity-0 drop-shadow transition-opacity group-hover:opacity-100"
                  />

                  {!arrastandoId && (
                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-ink/0 opacity-0 transition-all group-hover:bg-ink/50 group-hover:opacity-100">
                      {!img.capa && (
                        <button
                          type="button"
                          title="Definir como capa"
                          onClick={() => definirCapa(imovelId, img.id).then(() => router.refresh())}
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink hover:bg-brass hover:text-white"
                        >
                          <Star size={16} />
                        </button>
                      )}
                      <button
                        type="button"
                        title="Excluir foto"
                        onClick={() => {
                          if (!window.confirm("Excluir esta foto? Não dá para desfazer.")) return;
                          excluirImagem(imovelId, img.id, img.path).then(() => router.refresh());
                        }}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-danger hover:bg-danger hover:text-white"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
