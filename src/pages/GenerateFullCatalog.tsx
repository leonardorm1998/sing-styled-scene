import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface CatalogEntry {
  singer: string;
  music: string;
  letter: string;
}

export const GenerateFullCatalog = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [catalog, setCatalog] = useState<Record<string, CatalogEntry> | null>(null);
  const [stats, setStats] = useState({ total: 0, pages: 0 });

  const processFullCatalog = async () => {
    setIsProcessing(true);
    toast.info("Processando catálogo completo...");

    try {
      const response = await fetch('/catalogo-parsed-completo.txt');
      const text = await response.text();

      const catalogData: Record<string, CatalogEntry> = {};
      const lines = text.split('\n');
      let pageCount = 0;

      for (const line of lines) {
        // Conta páginas
        if (line.includes('## Page')) {
          pageCount++;
        }

        // Processa linhas de tabela
        if (line.trim().startsWith('|') && !line.includes('---')) {
          const parts = line.split('|')
            .map(p => p.trim())
            .filter(p => p);

          if (parts.length === 4) {
            const [singer, code, music, letter] = parts;

            // Ignora headers
            if (singer === 'CANTOR' || code === 'COD.' || code === 'COD' || code === '#') continue;
            if (singer === 'Musicas') continue;

            // Verifica se o código é numérico
            const cleanCode = code.trim();
            if (cleanCode && /^\d+$/.test(cleanCode)) {
              catalogData[cleanCode] = {
                singer: singer.trim(),
                music: music.trim(),
                letter: letter.trim()
              };
            }
          }
        }
      }

      setCatalog(catalogData);
      setStats({
        total: Object.keys(catalogData).length,
        pages: pageCount
      });

      toast.success(`${Object.keys(catalogData).length} músicas processadas de ${pageCount} páginas!`);
    } catch (error) {
      toast.error("Erro ao processar catálogo");
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!catalog) return;

    const jsonString = JSON.stringify(catalog, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'catalogo-completo.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success("JSON baixado com sucesso!");
  };

  useEffect(() => {
    processFullCatalog();
  }, []);

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="container max-w-4xl mx-auto">
        <Card className="p-8">
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold mb-2">
                Catálogo Completo - Geração de JSON
              </h1>
              <p className="text-muted-foreground">
                Processamento automático do catálogo completo de músicas
              </p>
            </div>

            {isProcessing ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
                <p className="text-muted-foreground">
                  Processando todas as páginas do catálogo...
                </p>
              </div>
            ) : catalog ? (
              <div className="space-y-4">
                <div className="bg-primary/10 border border-primary/20 rounded-lg p-6">
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Total de Músicas</p>
                      <p className="text-3xl font-bold text-primary">{stats.total}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Páginas Processadas</p>
                      <p className="text-3xl font-bold text-primary">{stats.pages}</p>
                    </div>
                  </div>
                  
                  <Button onClick={handleDownload} size="lg" className="w-full">
                    <Download className="w-4 h-4 mr-2" />
                    Baixar JSON Completo
                  </Button>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">
                    Preview (primeiras 5 músicas):
                  </h3>
                  <pre className="bg-muted p-4 rounded-lg overflow-auto max-h-96 text-xs">
                    {JSON.stringify(
                      Object.fromEntries(
                        Object.entries(catalog).slice(0, 5)
                      ),
                      null,
                      2
                    )}
                  </pre>
                </div>

                <div className="bg-green-50 dark:bg-green-950 p-4 rounded-lg border border-green-200 dark:border-green-800">
                  <h3 className="font-semibold mb-2 text-green-900 dark:text-green-100">
                    ✓ Processamento Concluído
                  </h3>
                  <p className="text-sm text-green-800 dark:text-green-200">
                    O catálogo completo foi processado com sucesso. 
                    O JSON está no formato solicitado com código como chave e objeto com singer, music e letter.
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
};
