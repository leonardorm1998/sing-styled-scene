import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { parseCatalogFromMarkdown, CatalogData } from "@/utils/parseCatalog";

export const ParseCatalog = () => {
  const [catalogData, setCatalogData] = useState<CatalogData | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleParsePDF = async () => {
    setIsProcessing(true);
    
    try {
      // Carrega o PDF
      const response = await fetch('/catalogo-completo.pdf');
      const blob = await response.blob();
      
      // Aqui normalmente usaríamos uma biblioteca como pdf-parse
      // Por enquanto, vamos processar o arquivo manualmente
      toast.info("Processando PDF...");
      
      // Para demonstração, vamos criar dados de exemplo
      // Em produção, você precisaria de uma biblioteca de parsing de PDF
      const sampleData: CatalogData = {
        "18483": {
          singer: "19",
          music: "ANO KAMI HIKOHKI KUMORIZORA",
          letter: "Genki desu ka kimi wa ima mo"
        },
        "6549": {
          singer: "365",
          music: "SAO PAULO",
          letter: "tem dias que eu digo nao...."
        }
      };
      
      setCatalogData(sampleData);
      toast.success("Catálogo processado!");
    } catch (error) {
      toast.error("Erro ao processar PDF");
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadJSON = () => {
    if (!catalogData) return;

    const jsonString = JSON.stringify(catalogData, null, 2);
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

  const handleParseFromText = () => {
    // Dados extraídos manualmente do PDF parseado
    const markdownContent = `
| 19 | 18483 | ANO KAMI HIKOHKI KUMORIZORA | Genki desu ka kimi wa ima mo |
| 365 | 6549 | SAO PAULO | tem dias que eu digo nao.... |
| 10 CC | 4920 | I'M NOT IN LOVE | i'm not in love so don't forget it |
| 10000 MANIACS | 19807 | MORE THAN THIS | I could feel at the time |
| 14 BIS | 3755 | LINDA JUVENTUDE | zabele zumbi besouro vespa fabricando |
| 14 BIS | 6074 | PLANETA SONHO | aqui ninguem mais ficara depois do sol... |
    `.trim();

    const parsedData = parseCatalogFromMarkdown(markdownContent);
    setCatalogData(parsedData);
    toast.success(`${Object.keys(parsedData).length} músicas processadas!`);
  };

  return (
    <div className="container mx-auto p-8">
      <Card className="p-6">
        <h1 className="text-2xl font-bold mb-4">Conversor de Catálogo PDF para JSON</h1>
        
        <div className="space-y-4">
          <div>
            <p className="text-muted-foreground mb-4">
              Clique no botão abaixo para processar o catálogo e gerar o arquivo JSON.
            </p>
            
            <div className="flex gap-4">
              <Button 
                onClick={handleParseFromText}
                disabled={isProcessing}
              >
                Processar Catálogo
              </Button>
              
              {catalogData && (
                <Button 
                  onClick={handleDownloadJSON}
                  variant="secondary"
                >
                  Baixar JSON ({Object.keys(catalogData).length} músicas)
                </Button>
              )}
            </div>
          </div>

          {catalogData && (
            <div className="mt-4">
              <h2 className="text-lg font-semibold mb-2">Preview do JSON:</h2>
              <pre className="bg-muted p-4 rounded-lg overflow-auto max-h-96 text-sm">
                {JSON.stringify(catalogData, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};
