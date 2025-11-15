// Utilitário para processar o catálogo completo do PDF parseado

interface CatalogEntry {
  singer: string;
  music: string;
  letter: string;
}

export const processFullCatalogText = async (filePath: string): Promise<Record<string, CatalogEntry>> => {
  try {
    const response = await fetch(filePath);
    const text = await response.text();
    
    return processCatalogText(text);
  } catch (error) {
    console.error('Erro ao processar catálogo:', error);
    throw error;
  }
};

export const processCatalogText = (text: string): Record<string, CatalogEntry> => {
  const catalog: Record<string, CatalogEntry> = {};
  const lines = text.split('\n');

  for (const line of lines) {
    // Procura por linhas de tabela que começam com pipe |
    if (line.trim().startsWith('|') && !line.includes('---')) {
      // Split por pipe e remove espaços
      const parts = line.split('|')
        .map(p => p.trim())
        .filter(p => p);

      // Deve ter 4 colunas: CANTOR, COD, MUSICA, INÍCIO DA LETRA
      if (parts.length === 4) {
        const [singer, code, music, letter] = parts;

        // Ignora headers da tabela
        if (singer === 'CANTOR' || code === 'COD.' || code === 'COD') continue;
        if (singer === 'Musicas') continue;
        if (code === '#') continue;

        // Verifica se o código é numérico
        const cleanCode = code.trim();
        if (cleanCode && /^\d+$/.test(cleanCode)) {
          catalog[cleanCode] = {
            singer: singer.trim(),
            music: music.trim(),
            letter: letter.trim()
          };
        }
      }
    }
  }

  return catalog;
};

// Processa o conteúdo parseado do PDF (50 primeiras páginas)
export const processFromParsedPDF = async (): Promise<Record<string, CatalogEntry>> => {
  return processFullCatalogText('/catalogo-parsed-completo.txt');
};
