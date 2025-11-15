// Utilitário para processar o catálogo PDF parseado e gerar JSON
// Este script processa o conteúdo parseado do PDF e cria um objeto JSON

export interface CatalogEntry {
  singer: string;
  music: string;
  letter: string;
}

export interface CatalogData {
  [code: string]: CatalogEntry;
}

export function parseCatalogFromMarkdown(markdownContent: string): CatalogData {
  const catalog: CatalogData = {};
  const lines = markdownContent.split('\n');
  
  for (const line of lines) {
    // Procura por linhas que começam com pipe | indicando linhas da tabela
    if (line.trim().startsWith('|') && !line.includes('---')) {
      const parts = line.split('|').map(p => p.trim()).filter(p => p);
      
      // Verifica se tem as 4 colunas esperadas: CANTOR, COD, MUSICA, INÍCIO DA LETRA
      if (parts.length === 4) {
        const [singer, code, music, letter] = parts;
        
        // Ignora cabeçalhos
        if (singer === 'CANTOR' || code === 'COD.' || code === 'COD') continue;
        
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
}
