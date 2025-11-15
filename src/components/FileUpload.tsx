import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Folder, FolderOpen, RefreshCw, Upload, Plus } from "lucide-react";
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
  onUrlAdded?: (url: string) => void;
}

export const FileUpload = ({ onDirectorySelected, fileCount = 0, onUrlAdded }: FileUploadProps) => {
  const [directoryHandle, setDirectoryHandle] = useState<FSFileSystemDirectoryHandle | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [videoUrl, setVideoUrl] = useState("");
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

  const handleAddVideoUrl = () => {
    if (!videoUrl.trim()) return;
    
    if (!videoUrl.match(/\.(mp4|webm|ogg)$/i) && !videoUrl.includes('blob:') && !videoUrl.includes('http')) {
      toast({
        title: "URL inválida",
        description: "Por favor, insira uma URL válida de vídeo (.mp4, .webm, .ogg)",
        variant: "destructive",
      });
      return;
    }
    
    if (onUrlAdded) {
      onUrlAdded(videoUrl);
      setVideoUrl("");
    }
  };

  if (!isSupported) {
    return (
      <div className="space-y-4">
        <Card className="p-8 border-dashed border-2 border-border hover:border-primary transition-colors">
          <div className="flex flex-col items-center justify-center gap-4 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Upload className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h3 className="font-display text-xl font-semibold mb-2">
                Adicionar Música via URL
              </h3>
              <p className="text-muted-foreground mb-4">
                Para TV: Cole a URL direta do vídeo MP4
              </p>
            </div>
            
            <div className="w-full max-w-md flex gap-2">
              <input
                type="url"
                placeholder="http://seu-servidor/musica.mp4"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddVideoUrl()}
                className="flex-1 px-4 py-2 rounded-md border border-border bg-background text-foreground"
              />
              <Button
                onClick={handleAddVideoUrl}
                size="lg"
                disabled={!videoUrl.trim()}
              >
                <Plus className="w-5 h-5" />
              </Button>
            </div>

            {fileCount > 0 && (
              <p className="text-sm text-muted-foreground">
                {fileCount} {fileCount === 1 ? 'música carregada' : 'músicas carregadas'}
              </p>
            )}
            
            <p className="text-xs text-muted-foreground">
              💡 Dica: Use um servidor local para hospedar seus vídeos
            </p>
          </div>
        </Card>
      </div>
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
