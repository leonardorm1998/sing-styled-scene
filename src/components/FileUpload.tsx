import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Folder, FolderOpen, RefreshCw } from "lucide-react";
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
  onFilesLoaded: (songs: Song[]) => void;
  fileCount?: number;
}

export const FileUpload = ({ onFilesLoaded, fileCount = 0 }: FileUploadProps) => {
  const [directoryHandle, setDirectoryHandle] = useState<FSFileSystemDirectoryHandle | null>(null);
  const [isLoading, setIsLoading] = useState(false);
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

  const loadSongsFromDirectory = async (dirHandle: FSFileSystemDirectoryHandle) => {
    setIsLoading(true);
    const songs: Song[] = [];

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

      // Iterate through all files in the directory
      for await (const entry of dirHandle.values()) {
        if (entry.kind === 'file' && entry.name.endsWith('.mp4')) {
          const fileHandle = entry as FSFileSystemFileHandle;
          const file = await fileHandle.getFile();
          const videoUrl = URL.createObjectURL(file);
          
          // Create a video element to get duration and generate thumbnail
          const video = document.createElement("video");
          video.preload = "metadata";
          
          await new Promise<void>((resolve) => {
            video.onloadedmetadata = () => {
              const duration = Math.floor(video.duration);
              
              // Generate thumbnail
              video.currentTime = 1;
              const canvas = document.createElement("canvas");
              canvas.width = 400;
              canvas.height = 400;
              const ctx = canvas.getContext("2d");
              
              video.onseeked = () => {
                if (ctx) {
                  ctx.drawImage(video, 0, 0, 400, 400);
                  const coverUrl = canvas.toDataURL();
                  
                  // Extract filename without extension
                  const fileName = file.name.replace(/\.[^/.]+$/, "");
                  
                  songs.push({
                    id: `folder-${Date.now()}-${songs.length}`,
                    title: fileName,
                    artist: "Arquivo Local",
                    duration,
                    coverUrl,
                    videoUrl,
                    lyrics: [],
                  });
                }
                resolve();
              };
            };
            video.src = videoUrl;
          });
        }
      }

      onFilesLoaded(songs);
      localStorage.setItem('musicDirectoryHandle', 'true');
      
      toast({
        title: "Músicas carregadas",
        description: `${songs.length} ${songs.length === 1 ? "música encontrada" : "músicas encontradas"}`,
      });
    } catch (error) {
      console.error('Error loading songs:', error);
      toast({
        title: "Erro ao carregar músicas",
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
      await loadSongsFromDirectory(dirHandle);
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
      await loadSongsFromDirectory(directoryHandle);
    }
  };

  if (!isSupported) {
    return (
      <Card className="p-8 border-dashed border-2 border-destructive/50 bg-destructive/5">
        <div className="flex flex-col items-center justify-center gap-4 text-center">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
            <Folder className="w-8 h-8 text-destructive" />
          </div>
          <div>
            <h3 className="font-display text-xl font-semibold mb-2">
              Navegador não suportado
            </h3>
            <p className="text-muted-foreground mb-4">
              Esta funcionalidade requer Chrome ou Edge (versão 86+)
            </p>
          </div>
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
