import { useState } from "react";
import { Song } from "@/types/song";
import { mockSongs } from "@/data/mockSongs";
import { KaraokePlayer } from "@/components/KaraokePlayer";
import { FileUpload } from "@/components/FileUpload";
import { Input } from "@/components/ui/input";
import { Mic2, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";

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
}

const Index = () => {
  const [queue, setQueue] = useState<Song[]>([]);
  const [directoryHandle, setDirectoryHandle] = useState<FSFileSystemDirectoryHandle | null>(null);
  const [availableFileNames, setAvailableFileNames] = useState<string[]>([]);
  const [manualSongInput, setManualSongInput] = useState("");
  const { toast } = useToast();

  const handleDirectorySelected = (dirHandle: FSFileSystemDirectoryHandle, fileNames: string[]) => {
    setDirectoryHandle(dirHandle);
    setAvailableFileNames(fileNames);
  };

  const loadSongFromFile = async (fileName: string): Promise<Song | null> => {
    if (!directoryHandle) return null;

    try {
      for await (const entry of directoryHandle.values()) {
        if (entry.kind === 'file' && entry.name === fileName) {
          const fileHandle = entry as FSFileSystemFileHandle;
          const file = await fileHandle.getFile();
          const videoUrl = URL.createObjectURL(file);
          
          // Create a video element to get duration and generate thumbnail
          const video = document.createElement("video");
          video.preload = "metadata";
          
          return new Promise<Song>((resolve) => {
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
                  const fileNameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
                  
                  resolve({
                    id: `folder-${Date.now()}`,
                    title: fileNameWithoutExt,
                    artist: "Arquivo Local",
                    duration,
                    coverUrl,
                    videoUrl,
                    lyrics: [],
                  });
                }
              };
            };
            video.src = videoUrl;
          });
        }
      }
    } catch (error) {
      console.error('Error loading song:', error);
      return null;
    }
    
    return null;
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

  const handleAddManualSong = async () => {
    if (!manualSongInput.trim()) return;
    
    const searchTerm = manualSongInput.toLowerCase();
    
    // First check mock songs
    const foundMockSong = mockSongs.find(song => 
      song.title.toLowerCase().includes(searchTerm) ||
      song.artist.toLowerCase().includes(searchTerm)
    );
    
    if (foundMockSong) {
      addToQueue(foundMockSong);
      setManualSongInput("");
      return;
    }
    
    // Then search in available file names
    const foundFileName = availableFileNames.find(name =>
      name.toLowerCase().includes(searchTerm)
    );
    
    if (foundFileName) {
      toast({
        title: "Carregando música...",
        description: "Por favor, aguarde",
      });
      
      const song = await loadSongFromFile(foundFileName);
      
      if (song) {
        addToQueue(song);
        setManualSongInput("");
      } else {
        toast({
          title: "Erro ao carregar música",
          description: "Não foi possível processar o arquivo",
          variant: "destructive",
        });
      }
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
          availableSongs={mockSongs}
          onAddToQueue={addToQueue}
          directoryHandle={directoryHandle}
          availableFileNames={availableFileNames}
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
              <FileUpload onDirectorySelected={handleDirectorySelected} fileCount={availableFileNames.length} />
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
