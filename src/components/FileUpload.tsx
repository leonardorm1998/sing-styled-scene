import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Folder, FolderOpen } from "lucide-react";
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
  onDirectorySelected: (handle: FSFileSystemDirectoryHandle) => void;
}

export const FileUpload = ({ onDirectorySelected }: FileUploadProps) => {
  const [directoryHandle, setDirectoryHandle] = useState<FSFileSystemDirectoryHandle | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [mp4Count, setMp4Count] = useState(0);
  const { toast } = useToast();

  // Check if File System Access API is supported
  const isSupported = 'showDirectoryPicker' in window;

  const handleSelectDirectory = async () => {
    if (!isSupported) {
      toast({
        title: "Não suportado",
        description: "Seu navegador não suporta seleção de pastas",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsLoading(true);
      const dirHandle = await window.showDirectoryPicker({
        mode: 'read',
        startIn: 'music'
      });
      
      // Request permission
      const permission = await dirHandle.queryPermission({ mode: 'read' });
      if (permission !== 'granted') {
        await dirHandle.requestPermission({ mode: 'read' });
      }
      
      // Count MP4 files
      let count = 0;
      for await (const entry of dirHandle.values()) {
        if (entry.kind === 'file' && entry.name.toLowerCase().endsWith('.mp4')) {
          count++;
        }
      }
      
      setDirectoryHandle(dirHandle);
      setMp4Count(count);
      onDirectorySelected(dirHandle);
      
      // Store reference (note: actual handle cannot be stored)
      localStorage.setItem('musicDirectoryHandle', 'selected');
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.error('Error selecting directory:', error);
        toast({
          title: "Erro",
          description: "Não foi possível selecionar a pasta",
          variant: "destructive",
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="p-6 border-dashed border-2 border-primary/20 bg-card/50 backdrop-blur-sm">
      <div className="space-y-4">
        {!isSupported ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground mb-4">
              Seu navegador não suporta seleção de pastas.
            </p>
            <p className="text-sm text-muted-foreground">
              Use Chrome, Edge ou outro navegador compatível.
            </p>
          </div>
        ) : !directoryHandle ? (
          <div className="text-center py-8">
            <Folder className="w-16 h-16 mx-auto mb-4 text-primary/50" />
            <h3 className="text-lg font-semibold mb-2">
              Selecione uma pasta de músicas
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Escolha uma pasta contendo arquivos MP4 com suas músicas de karaokê
            </p>
            <Button 
              onClick={handleSelectDirectory}
              disabled={isLoading}
              className="gap-2"
            >
              <Folder className="w-4 h-4" />
              {isLoading ? "Selecionando..." : "Selecionar Pasta"}
            </Button>
          </div>
        ) : (
          <div className="text-center py-8">
            <FolderOpen className="w-16 h-16 mx-auto mb-4 text-primary" />
            <h3 className="text-lg font-semibold mb-2">
              Pasta selecionada
            </h3>
            <p className="text-sm text-muted-foreground mb-2">
              {directoryHandle.name}
            </p>
            <p className="text-lg font-semibold text-primary mb-4">
              {mp4Count} arquivo{mp4Count !== 1 ? 's' : ''} MP4 encontrado{mp4Count !== 1 ? 's' : ''}
            </p>
            <Button 
              onClick={handleSelectDirectory}
              variant="outline"
              className="gap-2"
            >
              <Folder className="w-4 h-4" />
              Trocar Pasta
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
};

export type { FSFileSystemDirectoryHandle, FSFileSystemFileHandle };
