import { useState } from "react";
import { Song } from "@/types/song";
import { mockSongs } from "@/data/mockSongs";
import { KaraokePlayer } from "@/components/KaraokePlayer";
import { FileUpload } from "@/components/FileUpload";
import { Input } from "@/components/ui/input";
import { Mic2, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";

const Index = () => {
  const [queue, setQueue] = useState<Song[]>([]);
  const [uploadedSongs, setUploadedSongs] = useState<Song[]>([]);
  const [manualSongInput, setManualSongInput] = useState("");
  const { toast } = useToast();

  const allSongs = [...uploadedSongs, ...mockSongs];

  const handleFilesLoaded = (songs: Song[]) => {
    setUploadedSongs((prev) => [...prev, ...songs]);
    toast({
      title: "Músicas carregadas",
      description: `${songs.length} ${songs.length === 1 ? "música adicionada" : "músicas adicionadas"}`,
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

  const handleAddManualSong = () => {
    if (!manualSongInput.trim()) return;
    
    const foundSong = allSongs.find(song => 
      song.title.toLowerCase().includes(manualSongInput.toLowerCase()) ||
      song.artist.toLowerCase().includes(manualSongInput.toLowerCase())
    );
    
    if (foundSong) {
      addToQueue(foundSong);
      setManualSongInput("");
    } else {
      toast({
        title: "Música não encontrada",
        description: "Nenhuma música corresponde à sua busca",
        variant: "destructive",
      });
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
          availableSongs={allSongs}
          onAddToQueue={addToQueue}
        />
      ) : (
        <>
          {/* Header */}
          <header className="border-b border-border bg-card/30 backdrop-blur-sm sticky top-0 z-10">
            <div className="container mx-auto px-4 py-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full gradient-karaoke flex items-center justify-center">
                  <Mic2 className="w-6 h-6 text-white" />
                </div>
                <h1 className="font-display text-3xl font-bold gradient-karaoke-text">
                  Karaoke Pro
                </h1>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="container mx-auto px-4 py-16">
            <div className="max-w-2xl mx-auto">
              <FileUpload onFilesLoaded={handleFilesLoaded} fileCount={uploadedSongs.length} />
            </div>
          </main>

          {/* Floating Add Button */}
          <div className="fixed bottom-8 right-8 z-50">
            <div className="bg-card border border-border rounded-lg shadow-lg p-4 flex items-center gap-2">
              <Input
                type="text"
                placeholder="Adicionar música à fila..."
                value={manualSongInput}
                onChange={(e) => setManualSongInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddManualSong()}
                className="w-64"
              />
              <Button
                size="icon"
                onClick={handleAddManualSong}
                disabled={!manualSongInput.trim()}
                className="shrink-0"
              >
                <Plus className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Index;
