import { useState, useEffect, useRef } from "react";
import { Song } from "@/types/song";
import { Button } from "@/components/ui/button";
import { Play, Pause, SkipBack, X, SkipForward, Trash2, ListMusic, Plus } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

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

interface KaraokePlayerProps {
  song: Song;
  queue: Song[];
  onClose: () => void;
  onNext: () => void;
  onRemoveFromQueue: (index: number) => void;
  availableSongs: Song[];
  onAddToQueue: (song: Song) => void;
  directoryHandle: FSFileSystemDirectoryHandle | null;
  availableFileNames: string[];
}

export const KaraokePlayer = ({
  song,
  queue,
  onClose,
  onNext,
  onRemoveFromQueue,
  availableSongs,
  onAddToQueue,
  directoryHandle,
  availableFileNames,
}: KaraokePlayerProps) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [showQueue, setShowQueue] = useState(true);
  const [manualSongInput, setManualSongInput] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);

  // Sync video playback with state
  useEffect(() => {
    if (!videoRef.current || !song.videoUrl) return;

    if (isPlaying) {
      videoRef.current.play();
    } else {
      videoRef.current.pause();
    }
  }, [isPlaying, song.videoUrl]);

  // Update currentTime from video
  useEffect(() => {
    if (!videoRef.current || !song.videoUrl) return;

    const handleTimeUpdate = () => {
      if (videoRef.current) {
        setCurrentTime(videoRef.current.currentTime);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      if (queue.length > 0) {
        setTimeout(() => {
          onNext();
          setCurrentTime(0);
          setCurrentLineIndex(0);
          setIsPlaying(true);
        }, 1000);
      }
    };

    videoRef.current.addEventListener("timeupdate", handleTimeUpdate);
    videoRef.current.addEventListener("ended", handleEnded);

    return () => {
      if (videoRef.current) {
        videoRef.current.removeEventListener("timeupdate", handleTimeUpdate);
        videoRef.current.removeEventListener("ended", handleEnded);
      }
    };
  }, [song.videoUrl, queue.length, onNext]);

  // Fallback timer for songs without video
  useEffect(() => {
    if (song.videoUrl) return; // Skip if using video

    let interval: NodeJS.Timeout;

    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentTime((prev) => {
          const newTime = prev + 0.1;
          if (newTime >= song.duration) {
            setIsPlaying(false);
            if (queue.length > 0) {
              setTimeout(() => {
                onNext();
                setCurrentTime(0);
                setCurrentLineIndex(0);
                setIsPlaying(true);
              }, 1000);
            }
            return song.duration;
          }
          return newTime;
        });
      }, 100);
    }

    return () => clearInterval(interval);
  }, [isPlaying, song.duration, song.videoUrl, queue.length, onNext]);

  useEffect(() => {
    const nextLineIndex = song.lyrics.findIndex(
      (line, index) =>
        currentTime >= line.time && (index === song.lyrics.length - 1 || currentTime < song.lyrics[index + 1].time),
    );

    if (nextLineIndex !== -1) {
      setCurrentLineIndex(nextLineIndex);
    }
  }, [currentTime, song.lyrics]);

  const togglePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const restart = () => {
    setCurrentTime(0);
    setCurrentLineIndex(0);
    setIsPlaying(false);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
    }
  };

  const skipToNext = () => {
    if (queue.length > 0) {
      onNext();
      setCurrentTime(0);
      setCurrentLineIndex(0);
      setIsPlaying(true);
    }
  };

  const progress = (currentTime / song.duration) * 100;

  const getLyricsToShow = () => {
    const startIndex = Math.max(0, currentLineIndex - 1);
    const endIndex = Math.min(song.lyrics.length, currentLineIndex + 3);
    return song.lyrics.slice(startIndex, endIndex);
  };

  const loadSongFromFile = async (fileName: string): Promise<Song | null> => {
    if (!directoryHandle) return null;

    try {
      for await (const entry of directoryHandle.values()) {
        if (entry.kind === 'file' && entry.name === fileName) {
          const fileHandle = entry as FSFileSystemFileHandle;
          const file = await fileHandle.getFile();
          const videoUrl = URL.createObjectURL(file);
          
          const video = document.createElement("video");
          video.preload = "metadata";
          
          return new Promise<Song>((resolve) => {
            video.onloadedmetadata = () => {
              const duration = Math.floor(video.duration);
              
              video.currentTime = 1;
              const canvas = document.createElement("canvas");
              canvas.width = 400;
              canvas.height = 400;
              const ctx = canvas.getContext("2d");
              
              video.onseeked = () => {
                if (ctx) {
                  ctx.drawImage(video, 0, 0, 400, 400);
                  const coverUrl = canvas.toDataURL();
                  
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

  const handleAddManualSong = async () => {
    if (!manualSongInput.trim()) return;

    const searchTerm = manualSongInput.toLowerCase();

    // First check mock songs
    const foundMockSong = availableSongs.find(
      (s) =>
        s.title.toLowerCase().includes(searchTerm) ||
        s.artist.toLowerCase().includes(searchTerm),
    );

    if (foundMockSong) {
      onAddToQueue(foundMockSong);
      setManualSongInput("");
      return;
    }

    // Then search in available file names
    const foundFileName = availableFileNames.find(name =>
      name.toLowerCase().includes(searchTerm)
    );

    if (foundFileName) {
      const song = await loadSongFromFile(foundFileName);
      
      if (song) {
        onAddToQueue(song);
        setManualSongInput("");
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-background flex">
      {/* Main Player Area */}
      <div className="relative flex-1 flex flex-col">
        {/* Video Background (if available) */}
        {song.videoUrl && (
          <video
            ref={videoRef}
            src={song.videoUrl}
            className="absolute inset-0 w-full h-full object-cover"
            crossOrigin="anonymous"
          >
            <track kind="subtitles" />
          </video>
        )}

        <div className="relative z-10 flex-1 flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-border">
            <div>
              <h2 className="font-display text-2xl font-bold gradient-karaoke-text">{song.title}</h2>
              <p className="text-muted-foreground">{song.artist}</p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setShowQueue(!showQueue)}
                className="hover:bg-muted relative"
              >
                <ListMusic className="w-5 h-5" />
                {queue.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">
                    {queue.length}
                  </span>
                )}
              </Button>
              <Button variant="ghost" size="icon" onClick={onClose} className="hover:bg-muted">
                <X className="w-6 h-6" />
              </Button>
            </div>
          </div>

          {/* Lyrics Display - Hidden for videos */}
          {!song.videoUrl && (
            <div className="flex-1 flex items-center justify-center px-8 py-12 overflow-hidden">
              <div className="w-full max-w-4xl space-y-8">
                {getLyricsToShow().map((line, index) => {
                  const globalIndex = song.lyrics.indexOf(line);
                  const isCurrent = globalIndex === currentLineIndex;
                  const isPast = globalIndex < currentLineIndex;
                  const isUpcoming = globalIndex > currentLineIndex;

                  return (
                    <div
                      key={globalIndex}
                      className={`text-center transition-all duration-500 transform ${
                        isCurrent ? "scale-110 animate-highlight" : "scale-100"
                      }`}
                    >
                      <p
                        className={`font-display font-bold transition-all duration-500 ${
                          isCurrent
                            ? "text-5xl md:text-7xl text-karaoke-current animate-glow"
                            : isUpcoming
                              ? "text-3xl md:text-4xl text-karaoke-upcoming opacity-70"
                              : "text-2xl md:text-3xl text-karaoke-past opacity-40"
                        }`}
                      >
                        {line.text}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Controls */}
          <div className="p-6 border-t border-border bg-card/50 backdrop-blur-sm absolute w-full bottom-0">
            <div className="max-w-4xl mx-auto space-y-4">
              <Progress value={progress} className="h-2" />

              <div className="flex items-center justify-center gap-4">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={restart}
                  className="w-12 h-12 rounded-full border-primary/50 hover:bg-primary/10"
                >
                  <SkipBack className="w-5 h-5" />
                </Button>

                <Button
                  size="icon"
                  onClick={togglePlayPause}
                  className="w-16 h-16 rounded-full gradient-karaoke hover:opacity-90 transition-opacity"
                >
                  {isPlaying ? (
                    <Pause className="w-7 h-7 fill-current" />
                  ) : (
                    <Play className="w-7 h-7 fill-current ml-1" />
                  )}
                </Button>

                <Button
                  variant="outline"
                  size="icon"
                  onClick={skipToNext}
                  disabled={queue.length === 0}
                  className="w-12 h-12 rounded-full border-primary/50 hover:bg-primary/10 disabled:opacity-30"
                >
                  <SkipForward className="w-5 h-5" />
                </Button>
              </div>

              <div className="flex justify-center items-center gap-2 text-sm text-muted-foreground">
                <span>
                  {Math.floor(currentTime / 60)}:
                  {Math.floor(currentTime % 60)
                    .toString()
                    .padStart(2, "0")}
                </span>
                <span>/</span>
                <span>
                  {Math.floor(song.duration / 60)}:
                  {Math.floor(song.duration % 60)
                    .toString()
                    .padStart(2, "0")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Queue Sidebar */}
      {showQueue && (
        <div className="w-80 border-l border-border bg-card backdrop-blur-sm flex flex-col z-20">
          <div className="p-4 border-b border-border space-y-3">
            <h3 className="font-display text-lg font-semibold flex items-center gap-2">
              <ListMusic className="w-5 h-5" />
              Fila de Reprodução
            </h3>
            <p className="text-sm text-muted-foreground">
              {queue.length} {queue.length === 1 ? "música" : "músicas"} na fila
            </p>
            <div className="flex gap-2">
              <Input
                type="text"
                placeholder="Nome da música..."
                value={manualSongInput}
                onChange={(e) => setManualSongInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddManualSong()}
                className="flex-1"
              />
              <Button variant="outline" size="icon" onClick={handleAddManualSong} className="hover:bg-muted">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <ScrollArea className="flex-1 p-4">
            {queue.length > 0 ? (
              <div className="space-y-2">
                {queue.map((queueSong, index) => (
                  <Card key={`${queueSong.id}-${index}`} className="p-3 hover:bg-accent/50 transition-colors">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded bg-primary/10 flex items-center justify-center text-primary font-semibold flex-shrink-0">
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{queueSong.title}</p>
                        <p className="text-sm text-muted-foreground truncate">{queueSong.artist}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onRemoveFromQueue(index)}
                        className="flex-shrink-0 h-8 w-8 hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <ListMusic className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                <p className="text-sm text-muted-foreground">Nenhuma música na fila</p>
              </div>
            )}
          </ScrollArea>
        </div>
      )}
    </div>
  );
};
