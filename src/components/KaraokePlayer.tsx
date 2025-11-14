import { useState, useEffect, useRef } from "react";
import { Song } from "@/types/song";
import { Button } from "@/components/ui/button";
import { Play, Pause, SkipBack, X, SkipForward, Trash2, ListMusic, Plus } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import type { FSFileSystemDirectoryHandle, FSFileSystemFileHandle } from "./FileUpload";

interface KaraokePlayerProps {
  song: Song;
  queue: Song[];
  onClose: () => void;
  onNext: () => void;
  onRemoveFromQueue: (index: number) => void;
  directoryHandle: FSFileSystemDirectoryHandle | null;
  onAddToQueue: (song: Song) => void;
}

export const KaraokePlayer = ({
  song,
  queue,
  onClose,
  onNext,
  onRemoveFromQueue,
  directoryHandle,
  onAddToQueue,
}: KaraokePlayerProps) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [showQueue, setShowQueue] = useState(false);
  const [manualSongInput, setManualSongInput] = useState("");
  const [isLoadingSong, setIsLoadingSong] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { toast } = useToast();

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
    if (song.videoUrl) return;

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
      // Request permission if needed
      const permission = await directoryHandle.queryPermission({ mode: 'read' });
      if (permission !== 'granted') {
        await directoryHandle.requestPermission({ mode: 'read' });
      }

      // Search for the song in the directory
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

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const progress = song.duration > 0 ? (currentTime / song.duration) * 100 : 0;

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-background via-background to-primary/5 flex flex-col">
      {/* Header */}
      <div className="bg-card/30 backdrop-blur-sm border-b border-border p-4">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="hover:bg-destructive/10 hover:text-destructive"
            >
              <X className="w-5 h-5" />
            </Button>
            <div>
              <h2 className="font-display text-xl font-bold gradient-karaoke-text">
                {song.title}
              </h2>
              <p className="text-sm text-muted-foreground">{song.artist}</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setShowQueue(!showQueue)}
            className="relative"
          >
            <ListMusic className="w-5 h-5" />
            {queue.length > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">
                {queue.length}
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden flex">
        {/* Video/Lyrics Area */}
        <div className="flex-1 flex flex-col items-center justify-center p-8">
          {song.videoUrl && (
            <div className="w-full max-w-4xl aspect-video rounded-2xl overflow-hidden shadow-2xl mb-8 bg-black">
              <video
                ref={videoRef}
                src={song.videoUrl}
                className="w-full h-full object-contain"
              />
            </div>
          )}

          {song.lyrics.length > 0 && (
            <div className="w-full max-w-2xl">
              <ScrollArea className="h-48">
                <div className="space-y-4 p-4">
                  {song.lyrics.map((line, index) => (
                    <p
                      key={index}
                      className={`text-center text-2xl font-bold transition-all duration-300 ${
                        index === currentLineIndex
                          ? "text-primary scale-110"
                          : index < currentLineIndex
                          ? "text-muted-foreground/50"
                          : "text-muted-foreground"
                      }`}
                    >
                      {line.text}
                    </p>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
        </div>

        {/* Queue Sidebar */}
        {showQueue && (
          <Card className="w-80 m-4 flex flex-col border-l">
            <div className="p-4 border-b border-border">
              <h3 className="font-display text-lg font-bold mb-4">Fila de Reprodução</h3>
              
              {/* Manual Song Input */}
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
                        onClick={() => onRemoveFromQueue(index + 1)}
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
        )}
      </div>

      {/* Controls */}
      <div className="bg-card/30 backdrop-blur-sm border-t border-border p-6">
        <div className="container mx-auto">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-sm text-muted-foreground min-w-12">
              {formatTime(currentTime)}
            </span>
            <Progress value={progress} className="flex-1" />
            <span className="text-sm text-muted-foreground min-w-12 text-right">
              {formatTime(song.duration)}
            </span>
          </div>

          <div className="flex items-center justify-center gap-4">
            <Button
              variant="outline"
              size="icon"
              onClick={restart}
              className="hover:bg-primary/10"
            >
              <SkipBack className="w-5 h-5" />
            </Button>

            <Button
              size="icon"
              onClick={togglePlayPause}
              className="w-14 h-14 rounded-full gradient-karaoke hover:opacity-90"
            >
              {isPlaying ? (
                <Pause className="w-6 h-6" />
              ) : (
                <Play className="w-6 h-6 ml-1" />
              )}
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={onNext}
              disabled={queue.length === 0}
              className="hover:bg-primary/10"
            >
              <SkipForward className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
