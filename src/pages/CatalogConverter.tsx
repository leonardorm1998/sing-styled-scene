import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { FileText, Download } from "lucide-react";

interface CatalogEntry {
  singer: string;
  music: string;
  letter: string;
}

export const CatalogConverter = () => {
  const [jsonData, setJsonData] = useState<Record<string, CatalogEntry> | null>(null);
  const [stats, setStats] = useState({ total: 0, processed: 0 });

  const processTextContent = (text: string) => {
    const catalog: Record<string, CatalogEntry> = {};
    const lines = text.split('\n');
    let processed = 0;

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

          // Verifica se o código é numérico
          const cleanCode = code.trim();
          if (cleanCode && /^\d+$/.test(cleanCode)) {
            catalog[cleanCode] = {
              singer: singer.trim(),
              music: music.trim(),
              letter: letter.trim()
            };
            processed++;
          }
        }
      }
    }

    return { catalog, processed };
  };

  const handleProcessPDF = async () => {
    toast.info("Processando PDF (primeiras 50 páginas)...");

    try {
      // Carrega o conteúdo parseado do PDF (50 páginas - limitação do parser)
      const response = await fetch('/catalogo-parsed-completo.txt');
      const text = await response.text();
      
      const { catalog, processed } = processTextContent(text);

      setJsonData(catalog);
      setStats({
        total: Object.keys(catalog).length,
        processed
      });

      toast.success(`${Object.keys(catalog).length} músicas processadas (primeiras 50 páginas)!`);
      toast.info("Nota: O parser de PDF tem limite de 50 páginas. Para processar todas as 253 páginas, use a opção de upload de arquivo texto.");
    } catch (error) {
      toast.error("Erro ao processar PDF");
      console.error(error);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    toast.info("Processando arquivo...");

    try {
      const text = await file.text();
      const { catalog, processed } = processTextContent(text);

      setJsonData(catalog);
      setStats({
        total: Object.keys(catalog).length,
        processed
      });

      toast.success(`${Object.keys(catalog).length} músicas encontradas!`);
    } catch (error) {
      toast.error("Erro ao processar arquivo");
      console.error(error);
    }
  };

  const handleDownloadJSON = () => {
    if (!jsonData) return;

    const jsonString = JSON.stringify(jsonData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'catalogo-musicas.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success("JSON baixado com sucesso!");
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="container max-w-4xl mx-auto">
        <Card className="p-8">
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold mb-2">
                Conversor de Catálogo
              </h1>
              <p className="text-muted-foreground">
                Converta o catálogo de músicas de texto/markdown para formato JSON
              </p>
            </div>

            <div className="space-y-4">
              <div className="border-2 border-primary/20 bg-primary/5 rounded-lg p-6 text-center">
                <FileText className="w-12 h-12 mx-auto mb-4 text-primary" />
                <p className="mb-4 font-medium">
                  Processar primeiras 50 páginas do PDF
                </p>
                <Button onClick={handleProcessPDF} size="lg">
                  Processar 50 Primeiras Páginas
                </Button>
                <p className="mt-2 text-xs text-muted-foreground">
                  (Limitação: parser de PDF processa até 50 páginas)
                </p>
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">
                    ou
                  </span>
                </div>
              </div>

              <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
                <FileText className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
                <p className="mb-3 text-sm text-muted-foreground">
                  Faça upload de arquivo texto/markdown
                </p>
                <input
                  type="file"
                  accept=".txt,.md"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="file-upload"
                />
                <label htmlFor="file-upload">
                  <Button asChild variant="outline">
                    <span>Selecionar Arquivo</span>
                  </Button>
                </label>
              </div>
            </div>

            {jsonData && (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <div>
                    <p className="font-semibold">
                      {stats.total} músicas processadas
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Pronto para download
                    </p>
                  </div>
                  <Button onClick={handleDownloadJSON}>
                    <Download className="w-4 h-4 mr-2" />
                    Baixar JSON
                  </Button>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">Preview (primeiros 10):</h3>
                  <pre className="bg-muted p-4 rounded-lg overflow-auto max-h-96 text-xs">
                    {JSON.stringify(
                      Object.fromEntries(
                        Object.entries(jsonData).slice(0, 10)
                      ),
                      null,
                      2
                    )}
                  </pre>
                </div>
              </div>
            )}

            <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
              <h3 className="font-semibold mb-2 text-blue-900 dark:text-blue-100">
                Como processar todas as 253 páginas:
              </h3>
              <ol className="text-sm space-y-1 text-blue-800 dark:text-blue-200 list-decimal list-inside">
                <li>Use um conversor de PDF para texto online (ex: pdf2txt.com)</li>
                <li>Converta o PDF completo para arquivo .txt</li>
                <li>O arquivo deve ter tabelas no formato: | CANTOR | COD | MUSICA | LETRA |</li>
                <li>Faça upload do arquivo .txt aqui</li>
                <li>Baixe o JSON completo gerado</li>
              </ol>
              <div className="mt-3 pt-3 border-t border-blue-200 dark:border-blue-800">
                <p className="text-xs text-blue-700 dark:text-blue-300">
                  ⚠️ A ferramenta de parse automático processa apenas 50 páginas do PDF por limitação técnica.
                  Para obter todas as músicas, use a conversão manual.
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
