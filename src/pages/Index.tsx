import { useState } from "react";
import { Song } from "@/types/song";
import { mockSongs } from "@/data/mockSongs";
import { SongCard } from "@/components/SongCard";
import { KaraokePlayer } from "@/components/KaraokePlayer";
import { Input } from "@/components/ui/input";
import { Search, Mic2 } from "lucide-react";

const Index = () => {
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredSongs = mockSongs.filter(
    (song) =>
      song.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      song.artist.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      {selectedSong ? (
        <KaraokePlayer
          song={selectedSong}
          onClose={() => setSelectedSong(null)}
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
            <div className="mb-6">
              <h2 className="font-display text-2xl font-semibold mb-2">
                {searchQuery ? "Resultados da Busca" : "Músicas Disponíveis"}
              </h2>
              <p className="text-muted-foreground">
                {filteredSongs.length} {filteredSongs.length === 1 ? "música encontrada" : "músicas encontradas"}
              </p>
            </div>

            {filteredSongs.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {filteredSongs.map((song) => (
                  <SongCard
                    key={song.id}
                    song={song}
                    onSelect={setSelectedSong}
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
          </main>
        </>
      )}
    </div>
  );
};

export default Index;
