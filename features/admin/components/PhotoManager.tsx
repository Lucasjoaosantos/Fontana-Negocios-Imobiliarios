"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import Image from "next/image";
import { GripVertical, Star, Trash2, Upload } from "lucide-react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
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
  const [arrastandoId, setArrastandoId] = useState<string | null>(null);
  const [salvandoOrdem, setSalvandoOrdem] = useState(false);

  // Quando a página recarrega (upload, exclusão, capa), sincroniza com o banco
  const [imagensAnteriores, setImagensAnteriores] = useState(imagens);
  if (imagens !== imagensAnteriores) {
    setImagensAnteriores(imagens);
    setFotos(ordenar(imagens));
  }

  const sensors = useSensors(
    // Só começa a arrastar depois de mover 8px: assim os cliques nos botões continuam funcionando
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    // No celular: segurar 200ms para começar a arrastar (não atrapalha a rolagem)
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleDragStart(event: DragStartEvent) {
    setArrastandoId(String(event.active.id));
  }

  async function handleDragEnd(event: DragEndEvent) {
    setArrastandoId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const antes = fotos;
    const de = fotos.findIndex((f) => f.id === active.id);
    const para = fotos.findIndex((f) => f.id === over.id);
    const novaOrdem = arrayMove(fotos, de, para).map((f, i) => ({ ...f, ordem: i }));
    setFotos(novaOrdem);

    setErro(null);
    setSalvandoOrdem(true);
    try {
      await reordenarImagens(imovelId, novaOrdem.map((f) => f.id));
    } catch (err) {
      setFotos(antes); // volta como estava se der erro
      setErro(err instanceof Error ? err.message : "Erro ao salvar a ordem das fotos.");
    } finally {
      setSalvandoOrdem(false);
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

  const fotoArrastada = fotos.find((f) => f.id === arrastandoId) ?? null;
  const numeroArrastada = fotos.findIndex((f) => f.id === arrastandoId) + 1;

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

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={() => setArrastandoId(null)}
          >
            <SortableContext items={fotos.map((f) => f.id)} strategy={rectSortingStrategy}>
              <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {fotos.map((img, index) => (
                  <FotoOrdenavel
                    key={img.id}
                    img={img}
                    numero={index + 1}
                    onCapa={() => definirCapa(imovelId, img.id).then(() => router.refresh())}
                    onExcluir={() =>
                      excluirImagem(imovelId, img.id, img.path).then(() => router.refresh())
                    }
                  />
                ))}
              </div>
            </SortableContext>

            {/* "Fantasma" da foto que acompanha o mouse/dedo */}
            <DragOverlay>
              {fotoArrastada ? (
                <div className="relative aspect-square cursor-grabbing overflow-hidden rounded-sm border-2 border-brass shadow-2xl">
                  <Image src={fotoArrastada.url} alt="" fill className="object-cover" sizes="200px" />
                  <NumeroFoto numero={numeroArrastada} />
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        </>
      )}
    </div>
  );
}

function NumeroFoto({ numero }: { numero: number }) {
  return (
    <span className="absolute left-2 top-2 z-10 flex h-7 min-w-7 items-center justify-center rounded-full bg-ink/80 px-2 text-xs font-bold text-white shadow-md">
      {numero}
    </span>
  );
}

function FotoOrdenavel({
  img,
  numero,
  onCapa,
  onExcluir,
}: {
  img: Imagem;
  numero: number;
  onCapa: () => void;
  onExcluir: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: img.id,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      className={`group relative aspect-square cursor-grab touch-manipulation overflow-hidden rounded-sm border border-ink/10 active:cursor-grabbing ${
        isDragging ? "opacity-30" : ""
      }`}
    >
      <Image src={img.url} alt="" fill className="pointer-events-none object-cover" sizes="200px" />

      {/* Número da sequência no canto superior */}
      <NumeroFoto numero={numero} />

      {img.capa && (
        <span className="absolute right-2 top-2 z-10 rounded-sm bg-brass px-2 py-0.5 text-[10px] font-medium text-white">
          Capa
        </span>
      )}

      <GripVertical
        size={18}
        className="absolute bottom-2 right-2 z-10 text-white opacity-0 drop-shadow transition-opacity group-hover:opacity-100"
      />

      <div className="absolute inset-0 flex items-center justify-center gap-2 bg-ink/0 opacity-0 transition-all group-hover:bg-ink/50 group-hover:opacity-100">
        {!img.capa && (
          <button
            type="button"
            title="Definir como capa"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onCapa}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink hover:bg-brass hover:text-white"
          >
            <Star size={16} />
          </button>
        )}
        <button
          type="button"
          title="Excluir foto"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onExcluir}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-danger hover:bg-danger hover:text-white"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}
