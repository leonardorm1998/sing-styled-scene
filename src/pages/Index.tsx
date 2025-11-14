import { useState } from "react";
import { Song } from "@/types/song";
import { KaraokePlayer } from "@/components/KaraokePlayer";
import { FileUpload } from "@/components/FileUpload";
import { QueuePanel } from "@/components/QueuePanel";
import { Mic2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const Index = () => {
  const [queue, setQueue] = useState<Song[]>([]);
  const [directoryHandle, setDirectoryHandle] = useState<any>(null);
  const { toast } = useToast();

  const handleDirectorySelected = (handle: any) => {
    setDirectoryHandle(handle);
    toast({
      title: "Pasta selecionada",
      description: "Agora você pode adicionar músicas manualmente na fila de reprodução",
    });
  };

  const addToQueue = (song: Song) => {
    setQueue((prev) => [...prev, song]);
    toast({
      title: "Música adicionada à fila",
      description: `${song.title} - ${song.artist}`,
    });
  };

  const removeFromQueue = (index: number) => {
    setQueue((prev) => prev.filter((_, i) => i !== index));
  };

  const playNext = () => {
    if (queue.length > 1) {
      setQueue((prev) => prev.slice(1));
    } else {
      setQueue([]);
    }
  };

  const currentSong = queue.length > 0 ? queue[0] : null;

  return (
    <div className="min-h-screen bg-background">
      {currentSong ? (
        <KaraokePlayer
          song={currentSong}
          queue={queue.slice(1)}
          onClose={() => setQueue([])}
          onNext={playNext}
          onRemoveFromQueue={removeFromQueue}
          directoryHandle={directoryHandle}
          onAddToQueue={addToQueue}
        />
      ) : (
        <div className="min-h-screen p-4">
          <div className="flex flex-col items-center mb-8 pt-8">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-16 h-16 rounded-full gradient-karaoke flex items-center justify-center">
                <Mic2 className="w-8 h-8 text-white" />
              </div>
              <h1 className="font-display text-4xl font-bold gradient-karaoke-text">
                Karaoke Pro
              </h1>
            </div>
            
            <div className="max-w-md w-full">
              <FileUpload onDirectorySelected={handleDirectorySelected} />
            </div>
          </div>

          {directoryHandle && (
            <div className="max-w-2xl mx-auto">
              <QueuePanel
                queue={queue}
                onRemoveFromQueue={removeFromQueue}
                directoryHandle={directoryHandle}
                onAddToQueue={addToQueue}
                className="h-[600px]"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Index;
