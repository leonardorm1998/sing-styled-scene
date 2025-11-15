// Script para gerar o JSON completo do catálogo a partir do PDF parseado

interface CatalogEntry {
  singer: string;
  music: string;
  letter: string;
}

const catalogParsedText = `# Document parsed from: catalogo-completo.pdf

## Page 1


www.karaokebox.com.br

# CANTOR

# COD.

# MUSICA

# INÍCIO DA LETRA

| 19                            | 18483 | ANO KAMI HIKOHKI KUMORIZORA     | Genki desu ka kimi wa ima mo                      |
| ----------------------------- | ----- | ------------------------------- | ------------------------------------------------- |
| 365                           | 6549  | SAO PAULO                       | tem dias que eu digo nao....                      |
| 10 CC                         | 4920  | I'M NOT IN LOVE                 | i'm not in love so don't forget it                |
| 10000 MANIACS                 | 19807 | MORE THAN THIS                  | I could feel at the time                          |
| 14 BIS                        | 3755  | LINDA JUVENTUDE                 | zabele zumbi besouro vespa fabricando             |
| 14 BIS                        | 6074  | PLANETA SONHO                   | aqui ninguem mais ficara depois do sol...         |
| 14 BIS                        | 6197  | TODO AZUL DO MAR                | foi assim como ver o mar ...                      |
| 14 BIS                        | 7392  | NATURAL                         | penso em voce no seu jeito de falar               |
| 14 BIS                        | 7693  | ROMANCE                         | flores simples                                    |
| 14 BIS                        | 9556  | UMA VELHA CANCAO ROCK'N'ROLL    | olhe oh oh oh venha solte seu corpo n             |
| 14 BIS                        | 1039  | BOLA DE MEIA BOLA DE GUDE       | ha um menino ha um...                             |
| 3 DOORS DOWN                  | 9033  | HERE WITHOUT YOU                | a hundred days had made me older                  |
| 30 SECONDS TO MARS            | 20379 | THE KILL BURY ME                | What If I Wanted To Break                         |
| 4 NON BLONDES                 | 2578  | SPACEMAN                        | starry night bring me down...                     |
| 4 NON BLONDES                 | 9072  | WHAT'S UP                       | twenty-five years and my life is still            |
| 5 A SECO - MARIA GADU         | 15225 | EM PAZ                          | caiu do ceu se revelou anjo da noite e das manhas |
| 5 SECONDS OF SUMMER           | 19852 | SHE LOOKS SO PERFECT            | He-Ey E-Hey... Simmer Down Simmer Down            |
| 5 SECONDS OF SUMMER           | 20533 | COMPLETE MESS                   | Caught Up In Heaven But Your Heaven               |
| A BANDA MAIS BONITA DA CIDADE | 2748  | ORACAO                          | meu amor essa e a ultima oracao                   |
| A BANDA MAIS BONITA DA CIDADE | 15450 | CANCAO PRA NAO VOLTAR           | nao volte pra casa meu amor que aqui              |
| A COR DO SOM                  | 6402  | ABRI A PORTA                    | abri a porta apareci...                           |
| A COR DO SOM                  | 7175  | MENINO DEUS                     | menino deus um corpo azul-dourado                 |
| A COR DO SOM                  | 7480  | ZANZIBAR                        | no azul de jezebel no ceu de calcuta              |
| A COR DO SOM                  | 15200 | VIVA                            | viva a alegria e viva o prazer                    |
| A COR DO SOM                  | 17247 | SEMENTE DO AMOR                 | Sim E Como A Flor De Agua E Ar Luz E Calor        |
| A HA                          | 20508 | TOUCHY                          | Donna Found Us In Her Slow And Dreamy Way         |
| A TEENS                       | 4938  | MAMMA MIA                       | i've being cheated by you since i don't           |
| A TEENS                       | 4970  | SUPER TROUPER                   | super trouper beams are gonna blind me            |
`;

export const processCatalogToJSON = (text: string): Record<string, CatalogEntry> => {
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
        if (singer === 'CANTOR' || code === 'COD.' || code === 'COD' || code === '#') continue;
        if (singer === 'Musicas') continue;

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

// Para uso com fetch
export const generateCatalogFromFile = async (filePath: string): Promise<Record<string, CatalogEntry>> => {
  const response = await fetch(filePath);
  const text = await response.text();
  return processCatalogToJSON(text);
};

// Exporta função para gerar o catálogo
export const generateFullCatalog = () => processCatalogToJSON(catalogParsedText);
