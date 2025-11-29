import { useState } from "react";
import { Song } from "@/types/song";
import { mockSongs } from "@/data/mockSongs";
import { KaraokePlayer } from "@/components/KaraokePlayer";
import { useToast } from "@/hooks/use-toast";
import { useSongManager } from "@/hooks/useSongManager";
import { InitialKaraokeView } from "@/components/InitialKaraokeView";

interface FSFileSystemDirectoryHandle {
  kind: 'directory';
  name: string;
  values(): AsyncIterableIterator<any>;
}

const Index = () => {
  const [queue, setQueue] = useState<Song[]>([]);
  const [directoryHandle, setDirectoryHandle] = useState<FSFileSystemDirectoryHandle | null>(null);
  const [fileJsonHandle, setFileJsonHandle] = useState({ name: null, data: null });
  const [availableFileNames, setAvailableFileNames] = useState<string[]>([]);
  const { toast } = useToast();

  const addToQueue = (song: Song) => {
    setQueue((prev) => [...prev, song]);
    // toast({
    //   title: "Música adicionada à fila",
    //   description: `${song.title} - ${song.artist}`,
    // });
  };

  const { manualSongInput, handleAddManualSong, handleAddSongFromUrl, onMusicChange, isLoadingMusic } = useSongManager({
    directoryHandle,
    availableFileNames,
    mockSongs,
    onAddToQueue: addToQueue,
    fileJsonHandle
  });

  const handleDirectorySelected = (dirHandle: FSFileSystemDirectoryHandle, fileNames: string[]) => {
    setDirectoryHandle(dirHandle);
    setAvailableFileNames(fileNames);
  };

  const removeFromQueue = (index: number) => {
    const value = index + 1
    setQueue((prev) => prev.filter((_, i) => i !== value));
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
          availableSongs={mockSongs}
          onAddToQueue={addToQueue}
          directoryHandle={directoryHandle}
          availableFileNames={availableFileNames}
          fileJsonHandle={fileJsonHandle}
        />
      ) : (
        <InitialKaraokeView
          handleDirectorySelected={handleDirectorySelected}
          availableFileNames={availableFileNames}
          manualSongInput={manualSongInput}
          handleAddSongFromUrl={handleAddSongFromUrl}
          handleAddManualSong={handleAddManualSong}
          setFileJsonHandle={setFileJsonHandle}
          fileJsonHandle={fileJsonHandle}
          onMusicChange={onMusicChange}
          isLoadingMusic={isLoadingMusic}
        />
      )}
    </div>
  );
};

export default Index;
