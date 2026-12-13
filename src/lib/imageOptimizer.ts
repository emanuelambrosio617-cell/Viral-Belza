/**
 * Client-side automatic image optimizer for Gallery, Services, Team, and Logo uploads.
 * Resizes images to maxWidth (default 1200px) and compresses to WebP/JPEG so uploads
 * stay fast and strictly below Firestore's 1MB document ceiling.
 */
export async function optimizeImageFile(
  file: File,
  maxWidth = 1200,
  quality = 0.82,
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Por favor selecione um ficheiro de imagem válido (JPG, PNG ou WebP).');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler o ficheiro selecionado.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem não suportado pelo navegador.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetWidth = Math.max(1, Math.round(img.width * scale));
        const targetHeight = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Erro ao processar a imagem.'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        let result = canvas.toDataURL('image/webp', quality);
        if (!result.startsWith('data:image/webp')) {
          result = canvas.toDataURL('image/jpeg', quality);
        }

        // Extra pass if still above ~350KB
        if (result.length > 350000) {
          result = canvas.toDataURL('image/jpeg', 0.72);
        }

        if (result.length > 480000) {
          reject(new Error('A imagem é demasiado grande mesmo após otimização. Escolha uma imagem menor.'));
          return;
        }
        resolve(result);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function isSafeImageSrc(url: string | undefined | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/')
  );
}

export function sanitizeExternalUrl(url: string | undefined | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
