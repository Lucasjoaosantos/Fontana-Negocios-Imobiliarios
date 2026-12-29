"use client";

const CAMINHO_LOGO = "/brand/logo-fontana-transparente.png";

// Fotos de celular/câmera chegam enormes. 1920 px no lado maior enche a tela
// de um computador e deixa o arquivo muito mais leve no Supabase.
const LADO_MAXIMO = 1920;
const QUALIDADE = 0.85;

function carregarImagem(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function aplicarMarcaDagua(file: File): Promise<Blob> {
  const fotoUrl = URL.createObjectURL(file);
  const [foto, logo] = await Promise.all([
    carregarImagem(fotoUrl),
    carregarImagem(CAMINHO_LOGO),
  ]);
  URL.revokeObjectURL(fotoUrl);

  const canvas = document.createElement("canvas");
  const escala = Math.min(
    1,
    LADO_MAXIMO / Math.max(foto.naturalWidth, foto.naturalHeight)
  );
  canvas.width = Math.round(foto.naturalWidth * escala);
  canvas.height = Math.round(foto.naturalHeight * escala);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível processar a imagem.");

  // Fundo branco: a foto sempre sai em JPEG, que não tem transparência
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Desenha a foto já no tamanho reduzido
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(foto, 0, 0, canvas.width, canvas.height);

  // Marca d'água ocupa 45% da largura da foto, centralizada, proporção mantida
  const larguraMarca = canvas.width * 0.45;
  const alturaMarca = larguraMarca * (logo.naturalHeight / logo.naturalWidth);
  const x = (canvas.width - larguraMarca) / 2;
  const y = (canvas.height - alturaMarca) / 2;

  // Renderiza a logo em branco e semitransparente por cima da foto
  ctx.save();
  ctx.globalAlpha = 0.32;
  ctx.filter = "grayscale(1) brightness(0) invert(1)";
  ctx.drawImage(logo, x, y, larguraMarca, alturaMarca);
  ctx.restore();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error("Falha ao gerar imagem com marca d'água.")),
      "image/jpeg",
      QUALIDADE
    );
  });
}
