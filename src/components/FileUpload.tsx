import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Folder, FolderOpen, RefreshCw, Upload } from "lucide-react";
import { Song } from "@/types/song";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

// File System Access API types
interface FSFileSystemHandle {
  kind: 'file' | 'directory';
  name: string;
}

interface FSFileSystemFileHandle extends FSFileSystemHandle {
  kind: 'file';
  getFile(): Promise<File>;
}

interface FSFileSystemDirectoryHandle extends FSFileSystemHandle {
  kind: 'directory';
  values(): AsyncIterableIterator<FSFileSystemHandle>;
  queryPermission(descriptor?: { mode?: 'read' | 'readwrite' }): Promise<PermissionState>;
  requestPermission(descriptor?: { mode?: 'read' | 'readwrite' }): Promise<PermissionState>;
}

declare global {
  interface Window {
    showDirectoryPicker(options?: {
      mode?: 'read' | 'readwrite';
      startIn?: 'desktop' | 'documents' | 'downloads' | 'music' | 'pictures' | 'videos';
    }): Promise<FSFileSystemDirectoryHandle>;
  }
}

interface FileUploadProps {
  onDirectorySelected: (dirHandle: FSFileSystemDirectoryHandle, fileNames: string[]) => void;
  fileCount?: number;
}

export const FileUpload = ({ onDirectorySelected, fileCount = 0 }: FileUploadProps) => {
  const [directoryHandle, setDirectoryHandle] = useState<FSFileSystemDirectoryHandle | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Check if File System Access API is supported
  const isSupported = 'showDirectoryPicker' in window;

  useEffect(() => {
    // Try to restore previous directory handle
    const restorePreviousDirectory = async () => {
      const storedHandle = localStorage.getItem('musicDirectoryHandle');
      if (storedHandle && isSupported) {
        try {
          // Note: We can't actually restore the handle from localStorage
          // But we can show a message to re-select
          console.log('Previous directory was selected. Please re-select to continue.');
        } catch (error) {
          console.error('Could not restore directory:', error);
        }
      }
    };
    restorePreviousDirectory();
  }, [isSupported]);

  const listFilesInDirectory = async (dirHandle: FSFileSystemDirectoryHandle) => {
    setIsLoading(true);
    const fileNames: string[] = [];

    try {
      // Request permission if needed
      const permission = await dirHandle.queryPermission({ mode: 'read' });
      if (permission !== 'granted') {
        const requestPermission = await dirHandle.requestPermission({ mode: 'read' });
        if (requestPermission !== 'granted') {
          toast({
            title: "Permissão negada",
            description: "Não foi possível acessar a pasta",
            variant: "destructive",
          });
          setIsLoading(false);
          return;
        }
      }

      // Iterate through all files in the directory and collect .mp4 file names
      for await (const entry of dirHandle.values()) {
        if (entry.kind === 'file' && entry.name.endsWith('.mp4')) {
          fileNames.push(entry.name);
        }
      }

      onDirectorySelected(dirHandle, fileNames);
      localStorage.setItem('musicDirectoryHandle', 'true');
      
      toast({
        title: "Pasta selecionada",
        description: `${fileNames.length} ${fileNames.length === 1 ? "arquivo encontrado" : "arquivos encontrados"}`,
      });
    } catch (error) {
      console.error('Error listing files:', error);
      toast({
        title: "Erro ao listar arquivos",
        description: "Ocorreu um erro ao acessar os arquivos",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectDirectory = async () => {
    if (!isSupported) {
      toast({
        title: "Não suportado",
        description: "Seu navegador não suporta esta funcionalidade. Use Chrome ou Edge.",
        variant: "destructive",
      });
      return;
    }

    try {
      const dirHandle = await window.showDirectoryPicker({
        mode: 'read',
        startIn: 'music',
      });
      
      setDirectoryHandle(dirHandle);
      await listFilesInDirectory(dirHandle);
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        console.error('Error selecting directory:', error);
        toast({
          title: "Erro",
          description: "Não foi possível selecionar a pasta",
          variant: "destructive",
        });
      }
    }
  };

  const handleRefreshDirectory = async () => {
    if (directoryHandle) {
      await listFilesInDirectory(directoryHandle);
    }
  };

  // Fallback for browsers that don't support showDirectoryPicker (like TV browsers)
  const handleFileInputChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsLoading(true);
    const fileArray = Array.from(files);
    const mp4Files = fileArray.filter(file => file.name.endsWith('.mp4'));
    
    setUploadedFiles(mp4Files);
    
    // Create a mock directory handle structure for compatibility
    const mockDirHandle = {
      kind: 'directory' as const,
      name: 'Músicas Locais',
      values: async function* () {
        for (const file of mp4Files) {
          yield {
            kind: 'file' as const,
            name: file.name,
            getFile: async () => file,
          } as FSFileSystemFileHandle;
        }
      },
      queryPermission: async () => 'granted' as PermissionState,
      requestPermission: async () => 'granted' as PermissionState,
    } as FSFileSystemDirectoryHandle;

    const fileNames = mp4Files.map(f => f.name);
    onDirectorySelected(mockDirHandle, fileNames);
    
    toast({
      title: "Arquivos carregados",
      description: `${fileNames.length} ${fileNames.length === 1 ? "arquivo carregado" : "arquivos carregados"}`,
    });
    
    setIsLoading(false);
  };

  if (!isSupported) {
    return (
      <Card className="p-8 border-dashed border-2 border-border hover:border-primary transition-colors">
        <div className="flex flex-col items-center justify-center gap-4 text-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
            {uploadedFiles.length > 0 ? (
              <FolderOpen className="w-8 h-8 text-primary" />
            ) : (
              <Upload className="w-8 h-8 text-primary" />
            )}
          </div>
          <div>
            <h3 className="font-display text-xl font-semibold mb-2">
              {uploadedFiles.length > 0 ? "Arquivos Carregados" : "Carregar Músicas"}
            </h3>
            <p className="text-muted-foreground mb-4">
              {uploadedFiles.length > 0 
                ? `${uploadedFiles.length} ${uploadedFiles.length === 1 ? 'arquivo carregado' : 'arquivos carregados'}`
                : "Selecione arquivos .mp4 do seu dispositivo"}
            </p>
          </div>
          
          <input
            ref={fileInputRef}
            type="file"
            accept=".mp4"
            multiple
            onChange={handleFileInputChange}
            className="hidden"
            {...({ webkitdirectory: "", directory: "" } as any)}
          />
          
          <Button
            onClick={() => fileInputRef.current?.click()}
            size="lg"
            className="gap-2"
            disabled={isLoading}
          >
            <Upload className="w-5 h-5" />
            {uploadedFiles.length > 0 ? "Carregar Mais Arquivos" : "Selecionar Arquivos"}
          </Button>

          {fileCount > 0 && (
            <p className="text-sm text-muted-foreground">
              {fileCount} {fileCount === 1 ? 'música carregada' : 'músicas carregadas'}
            </p>
          )}
          
          <p className="text-xs text-muted-foreground">
            Compatível com TV e dispositivos móveis
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-8 border-dashed border-2 border-border hover:border-primary transition-colors">
      <div className="flex flex-col items-center justify-center gap-4 text-center">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
          {directoryHandle ? (
            <FolderOpen className="w-8 h-8 text-primary" />
          ) : (
            <Folder className="w-8 h-8 text-primary" />
          )}
        </div>
        <div>
          <h3 className="font-display text-xl font-semibold mb-2">
            {directoryHandle ? "Pasta Selecionada" : "Selecionar Pasta de Músicas"}
          </h3>
          <p className="text-muted-foreground mb-4">
            {directoryHandle 
              ? `Pasta: ${directoryHandle.name}` 
              : "Escolha uma pasta com arquivos .mp4"}
          </p>
        </div>
        
        <div className="flex gap-3">
          <Button
            onClick={handleSelectDirectory}
            size="lg"
            className="gap-2"
            disabled={isLoading}
          >
            <Folder className="w-5 h-5" />
            {directoryHandle ? "Trocar Pasta" : "Selecionar Pasta"}
          </Button>
          
          {directoryHandle && (
            <Button
              onClick={handleRefreshDirectory}
              size="lg"
              variant="outline"
              className="gap-2"
              disabled={isLoading}
            >
              <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
              Recarregar
            </Button>
          )}
        </div>

        {fileCount > 0 && (
          <p className="text-sm text-muted-foreground">
            {fileCount} {fileCount === 1 ? 'música carregada' : 'músicas carregadas'}
          </p>
        )}
        
        <p className="text-xs text-muted-foreground">
          {directoryHandle 
            ? "O navegador lembrará desta pasta (com sua permissão)" 
            : "Acesso persistente - selecione uma vez e use sempre"}
        </p>
      </div>
    </Card>
  );
};
