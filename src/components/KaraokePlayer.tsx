import { useState, useEffect } from "react";
import { Song } from "@/types/song";
import { Button } from "@/components/ui/button";
import { Play, Pause, SkipBack, X } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface KaraokePlayerProps {
  song: Song;
  onClose: () => void;
}

export const KaraokePlayer = ({ song, onClose }: KaraokePlayerProps) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentTime((prev) => {
          const newTime = prev + 0.1;
          if (newTime >= song.duration) {
            setIsPlaying(false);
            return song.duration;
          }
          return newTime;
        });
      }, 100);
    }

    return () => clearInterval(interval);
  }, [isPlaying, song.duration]);

  useEffect(() => {
    const nextLineIndex = song.lyrics.findIndex(
      (line, index) => 
        currentTime >= line.time && 
        (index === song.lyrics.length - 1 || currentTime < song.lyrics[index + 1].time)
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
  };

  const progress = (currentTime / song.duration) * 100;

  const getLyricsToShow = () => {
    const startIndex = Math.max(0, currentLineIndex - 1);
    const endIndex = Math.min(song.lyrics.length, currentLineIndex + 3);
    return song.lyrics.slice(startIndex, endIndex);
  };

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-border">
        <div>
          <h2 className="font-display text-2xl font-bold gradient-karaoke-text">
            {song.title}
          </h2>
          <p className="text-muted-foreground">{song.artist}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="hover:bg-muted"
        >
          <X className="w-6 h-6" />
        </Button>
      </div>

      {/* Lyrics Display */}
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
                  isCurrent 
                    ? "scale-110 animate-highlight" 
                    : "scale-100"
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

      {/* Controls */}
      <div className="p-6 border-t border-border bg-card/50 backdrop-blur-sm">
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
          </div>

          <div className="flex justify-center items-center gap-2 text-sm text-muted-foreground">
            <span>{Math.floor(currentTime / 60)}:{Math.floor(currentTime % 60).toString().padStart(2, "0")}</span>
            <span>/</span>
            <span>{Math.floor(song.duration / 60)}:{Math.floor(song.duration % 60).toString().padStart(2, "0")}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
