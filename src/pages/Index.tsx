import { useState } from "react";
import { Song } from "@/types/song";
import { mockSongs } from "@/data/mockSongs";
import { SongCard } from "@/components/SongCard";
import { KaraokePlayer } from "@/components/KaraokePlayer";
import { FileUpload } from "@/components/FileUpload";
import { Input } from "@/components/ui/input";
import { Search, Mic2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const Index = () => {
  const [queue, setQueue] = useState<Song[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [uploadedSongs, setUploadedSongs] = useState<Song[]>([]);
  const { toast } = useToast();

  const allSongs = [...uploadedSongs, ...mockSongs];

  const filteredSongs = allSongs.filter(
    (song) =>
      song.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      song.artist.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredUploadedSongs = uploadedSongs.filter(
    (song) =>
      song.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      song.artist.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredMockSongs = mockSongs.filter(
    (song) =>
      song.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      song.artist.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-full gradient-karaoke flex items-center justify-center">
                  <Mic2 className="w-6 h-6 text-white" />
                </div>
                <h1 className="font-display text-3xl font-bold gradient-karaoke-text">
                  Karaoke Pro
                </h1>
              </div>
              
              <div className="relative max-w-2xl">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Buscar músicas ou artistas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-12 h-12 bg-muted/50 border-border focus:border-primary transition-colors"
                />
              </div>
            </div>
          </header>

          {/* Song Grid */}
          <main className="container mx-auto px-4 py-8">
            <Tabs defaultValue="all" className="w-full">
              <TabsList className="mb-6">
                <TabsTrigger value="all">
                  Todas ({filteredSongs.length})
                </TabsTrigger>
                <TabsTrigger value="uploaded">
                  Minhas Músicas ({filteredUploadedSongs.length})
                </TabsTrigger>
                <TabsTrigger value="examples">
                  Exemplos ({filteredMockSongs.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="all">
                {filteredSongs.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {filteredSongs.map((song) => (
                      <SongCard
                        key={song.id}
                        song={song}
                        onSelect={addToQueue}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16">
                    <div className="w-24 h-24 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
                      <Search className="w-12 h-12 text-muted-foreground" />
                    </div>
                    <h3 className="font-display text-xl font-semibold mb-2">
                      Nenhuma música encontrada
                    </h3>
                    <p className="text-muted-foreground">
                      Tente buscar com outros termos
                    </p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="uploaded">
                {uploadedSongs.length === 0 ? (
                  <FileUpload onFilesLoaded={handleFilesLoaded} />
                ) : filteredUploadedSongs.length > 0 ? (
                  <div className="space-y-6">
                    <FileUpload onFilesLoaded={handleFilesLoaded} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                      {filteredUploadedSongs.map((song) => (
                        <SongCard
                          key={song.id}
                          song={song}
                          onSelect={addToQueue}
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-16">
                    <div className="w-24 h-24 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
                      <Search className="w-12 h-12 text-muted-foreground" />
                    </div>
                    <h3 className="font-display text-xl font-semibold mb-2">
                      Nenhuma música encontrada
                    </h3>
                    <p className="text-muted-foreground">
                      Tente buscar com outros termos
                    </p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="examples">
                {filteredMockSongs.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {filteredMockSongs.map((song) => (
                      <SongCard
                        key={song.id}
                        song={song}
                        onSelect={addToQueue}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16">
                    <div className="w-24 h-24 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
                      <Search className="w-12 h-12 text-muted-foreground" />
                    </div>
                    <h3 className="font-display text-xl font-semibold mb-2">
                      Nenhuma música encontrada
                    </h3>
                    <p className="text-muted-foreground">
                      Tente buscar com outros termos
                    </p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </main>
        </>
      )}
    </div>
  );
};

export default Index;
