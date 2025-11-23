import { FileJson, FileUp, Upload } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

export const MusicJsonFileUpload = ({ setFileJsonHandle, fileJsonHandle }) => {
  const selectedFile = fileJsonHandle?.name

  const handleFileChange = (event) => {
    const file = event?.target?.files?.[0];
    
    if (!file) {
      console.log("Nenhum arquivo selecionado.");
      return;
    }

    if (file.type !== 'application/json') {
      console.log("Por favor, selecione um arquivo JSON válido.");
      return;
    }

    // 2. Lógica de leitura do arquivo
    const reader = new FileReader();

    reader.onload = (e) => {
      const fileContent = e.target?.result;

      try {
        const data = JSON.parse(fileContent as string);
        setFileJsonHandle({  
          name: file.name, 
          data
        })

      } catch (err) {
        // 4. Falha: Atualiza o erro
        setFileJsonHandle({  
          name: null, 
          data: null
        })
        console.log('Erro ao analisar o JSON (Arquivo malformado): ' + err.message);
      }
    };

    reader.readAsText(file);
  };

  return (
    <Card className="p-8 border-dashed border-2 border-border hover:border-primary transition-colors">
      <div className="flex flex-col items-center justify-center gap-4 text-center">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
          {selectedFile ? (
            <FileUp className="w-8 h-8 text-primary" />
          ) : (
            <FileJson className="w-8 h-8 text-primary" />
          )}
        </div>
        <div>
          <h3 className="font-display text-xl font-semibold mb-2">
            {selectedFile ? "arquivo Selecionado" : "Selecionar dicionário para musicas"}
          </h3>
          <p className="text-muted-foreground mb-4">
            {selectedFile
              ? `arquivo: ${selectedFile}`
              : "Escolha arquivo .json"}
          </p>
        </div>

        <div className="flex gap-3">
          <label
            htmlFor="json-upload"
            className="flex bg-primary items-center justify-center p-3 text-white rounded-lg cursor-pointer transition-colors font-medium space-x-2"
          >
            <Upload className="w-5 h-5" />
            <span>{selectedFile ? `Trocar Arquivo` : 'Selecionar Arquivo'}</span>

            {/* Input de Arquivo Escondido */}
            <input
              id="json-upload"
              type="file"
              accept=".json"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        {!!selectedFile && (
          <p className="text-sm text-muted-foreground">
            arquivo carregado
          </p>
        )}
      </div>
    </Card>
  );
};
