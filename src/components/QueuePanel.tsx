import { Song } from "@/types/song";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { Trash2, Plus } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import type { FSFileSystemDirectoryHandle, FSFileSystemFileHandle } from "./FileUpload";

interface QueuePanelProps {
  queue: Song[];
  onRemoveFromQueue: (index: number) => void;
  directoryHandle: FSFileSystemDirectoryHandle | null;
  onAddToQueue: (song: Song) => void;
  className?: string;
}

export const QueuePanel = ({
  queue,
  onRemoveFromQueue,
  directoryHandle,
  onAddToQueue,
  className = "",
}: QueuePanelProps) => {
  const [manualSongInput, setManualSongInput] = useState("");
  const [isLoadingSong, setIsLoadingSong] = useState(false);
  const { toast } = useToast();

  const handleAddManualSong = async () => {
    if (!manualSongInput.trim() || !directoryHandle) {
      toast({
        title: "Erro",
        description: "Digite o nome da música e selecione uma pasta primeiro",
        variant: "destructive",
      });
      return;
    }

    setIsLoadingSong(true);

    try {
      const permission = await directoryHandle.queryPermission({ mode: 'read' });
      if (permission !== 'granted') {
        await directoryHandle.requestPermission({ mode: 'read' });
      }

      for await (const entry of directoryHandle.values()) {
        if (entry.kind === 'file' && entry.name.endsWith('.mp4')) {
          const fileName = entry.name.replace('.mp4', '').toLowerCase();
          const searchQuery = manualSongInput.toLowerCase();
          
          if (fileName.includes(searchQuery)) {
            const fileHandle = entry as FSFileSystemFileHandle;
            const file = await fileHandle.getFile();
            const videoUrl = URL.createObjectURL(file);
            
            const newSong: Song = {
              id: `manual-${Date.now()}-${file.name}`,
              title: entry.name.replace('.mp4', ''),
              artist: 'Música Local',
              duration: 0,
              coverUrl: '',
              lyrics: [],
              videoUrl: videoUrl,
            };

            onAddToQueue(newSong);
            setManualSongInput("");
            toast({
              title: "Música adicionada",
              description: newSong.title,
            });
            setIsLoadingSong(false);
            return;
          }
        }
      }

      toast({
        title: "Música não encontrada",
        description: "Nenhuma música com esse nome foi encontrada na pasta",
        variant: "destructive",
      });
    } catch (error) {
      console.error('Error loading song:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar a música",
        variant: "destructive",
      });
    } finally {
      setIsLoadingSong(false);
    }
  };

  return (
    <Card className={`flex flex-col ${className}`}>
      <div className="p-4 border-b border-border">
        <h3 className="font-display text-lg font-bold mb-4">Fila de Reprodução</h3>
        
        <div className="flex gap-2 mb-4">
          <Input
            placeholder="Nome da música..."
            value={manualSongInput}
            onChange={(e) => setManualSongInput(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                handleAddManualSong();
              }
            }}
            disabled={isLoadingSong || !directoryHandle}
            className="flex-1"
          />
          <Button
            size="icon"
            onClick={handleAddManualSong}
            disabled={isLoadingSong || !directoryHandle || !manualSongInput.trim()}
            className="shrink-0"
          >
            <Plus className="w-4 h-4" />
          </Button>
        </div>
        
        {!directoryHandle && (
          <p className="text-xs text-muted-foreground text-center">
            Selecione uma pasta para adicionar músicas
          </p>
        )}
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-2">
          {queue.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              Nenhuma música na fila
            </p>
          ) : (
            queue.map((queuedSong, index) => (
              <div
                key={`${queuedSong.id}-${index}`}
                className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">
                    {queuedSong.title}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {queuedSong.artist}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemoveFromQueue(index)}
                  className="shrink-0 hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </Card>
  );
};
