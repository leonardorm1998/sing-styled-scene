import { useState, useEffect, useRef } from "react";
import { Song } from "@/types/song";
import { Button } from "@/components/ui/button";
import { Play, Pause, SkipBack, X, SkipForward } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { QueuePanel } from "@/components/QueuePanel";
import type { FSFileSystemDirectoryHandle } from "./FileUpload";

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
      </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden flex">
        {/* Video/Lyrics Area */}
        <div className="flex-1 flex flex-col items-center justify-center p-4 lg:p-8">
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

        {/* Queue Sidebar - Always visible */}
        <QueuePanel
          queue={queue}
          onRemoveFromQueue={(index) => onRemoveFromQueue(index + 1)}
          directoryHandle={directoryHandle}
          onAddToQueue={onAddToQueue}
          className="w-80 m-4 border-l"
        />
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
