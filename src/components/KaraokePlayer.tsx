import { useState, useEffect, useRef } from "react";
import { Song } from "@/types/song";
import { Button } from "@/components/ui/button";
import { Play, Pause, X, SkipForward, ListMusic, RefreshCw, Star } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { useSongManager } from "@/hooks/useSongManager";
import { PlayQueue } from "./PlayQueue";
import { motion, AnimatePresence } from "framer-motion";
import { inputRef } from "@/refs/field-karaoke-queue";

interface FSFileSystemDirectoryHandle {
  kind: 'directory';
  name: string;
  values(): AsyncIterableIterator<any>;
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
  fileJsonHandle,
  directoryHandle,
  availableFileNames,
}: KaraokePlayerProps) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [showQueue, setShowQueue] = useState(true);
  const [showScore, setShowScore] = useState(false);
  const [score, setScore] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  const queueCount = queue?.length

  const { manualSongInput, handleAddManualSong, onMusicChange, isLoadingMusic } = useSongManager({
    directoryHandle,
    availableFileNames,
    mockSongs: availableSongs,
    onAddToQueue,
    fileJsonHandle
  });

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
      // Generate fictional score (70-100)
      const randomScore = Math.floor(Math.random() * 31) + 70;
      setScore(randomScore);
      setShowScore(true);

      // Hide score and advance after 5 seconds
      setTimeout(() => {
        const scoreContainer = document.getElementById("score-container")
        setShowScore(false);
        if (queue.length > 0 && scoreContainer) {
          setTimeout(() => {
            skipToNext()
          }, 500);
        }
      }, 5000);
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
            // Generate fictional score (70-100)
            const randomScore = Math.floor(Math.random() * 31) + 70;
            setScore(randomScore);
            setShowScore(true);
            
            // Hide score and advance after 5 seconds
            setTimeout(() => {
              setShowScore(false);
              if (queue.length > 0) {
                setTimeout(() => {
                  onNext();
                  setCurrentTime(0);
                  setIsPlaying(true);
                }, 500);
              }
            }, 5000);
            return song.duration;
          }
          return newTime;
        });
      }, 100);
    }

    return () => clearInterval(interval);
  }, [isPlaying, song.duration, song.videoUrl, queue.length, onNext]);

  const togglePlayPause = () => {
    setIsPlaying(current => !current);
  };

  const restart = () => {
    setCurrentTime(0);
    setIsPlaying(false);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
    }
  };

  const skipToNext = () => {
    if (queue.length > 0) {
      setShowScore(false);
      onNext();
      setCurrentTime(0);
      setIsPlaying(true);
    }
  };

  const toggleShowQueue = (value?) => {
    return setShowQueue(current => value || !current)
  }

  const focusMusicField = async () => {
    await toggleShowQueue(true)
    inputRef.current && inputRef.current?.focus?.()
  }

  const onPressKeyboard = (event) => {
    const isSpaceBar = event.key === ' '
    const isArrowRight = event.key === 'ArrowRight'
    const isLetter_M = event.key === 'm'
    const isLetter_K = event.key === 'k'
    if (isSpaceBar) return togglePlayPause()
    if (isArrowRight) return skipToNext()
    if (isLetter_M) return toggleShowQueue()
    if (isLetter_K) return focusMusicField()
  };

  useEffect(() => {
    window.addEventListener('keydown', onPressKeyboard);
    return () => {
      window.removeEventListener('keydown', onPressKeyboard);
    };
  }, [queueCount]);

  const progress = (currentTime / song.duration) * 100;

  return (
    <div className="fixed inset-0 z-50 bg-background flex">
      {/* Main Player Area */}
      <div className="relative flex-1 flex flex-col">
        {/* Video Background (if available) */}
        {song.videoUrl && (
          <video
            ref={videoRef}
            src={song.videoUrl}
            className="absolute inset-0 w-full h-full object-fill"
            crossOrigin="anonymous"
          >
            <track kind="subtitles" />
          </video>
        )}

        <div className="relative z-10 flex-1 flex flex-col">
          {/* Header */}
          <div className="flex items-center p-6 justify-end">
            {/* <div>
              <h2 className="font-display text-2xl font-bold gradient-karaoke-text">{song.title}</h2>
              <p className="text-muted-foreground">{song.artist}</p>
            </div> */}
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() => toggleShowQueue()}
                className="hover:bg-muted relative"
              >
                <ListMusic className="w-5 h-5" />
                {queue.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">
                    {queue.length}
                  </span>
                )}
              </Button>
              <Button variant="outline" size="icon" onClick={onClose} className="hover:bg-muted">
                <X className="w-6 h-6" />
              </Button>
            </div>
          </div>

          {/* Controls */}
          <div className="group">
            <div className="mx-auto p-4 space-y-4 border-t border-border bg-card/50 backdrop-blur-sm absolute w-full bottom-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <Progress value={progress} className="h-2" />

              <div className="flex items-center justify-center gap-4">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={restart}
                  className="w-12 h-12 rounded-full border-primary/50 hover:bg-primary/10"
                >
                  <RefreshCw className="w-5 h-5" />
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
        <PlayQueue
          queue={queue}
          onRemoveFromQueue={onRemoveFromQueue}
          manualSongInput={manualSongInput}
          handleAddManualSong={handleAddManualSong}
          onMusicChange={onMusicChange}
          isLoadingMusic={isLoadingMusic}
        />
      )}

      {/* Score Display */}
      <AnimatePresence>
        {showScore && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-background/95 backdrop-blur-lg"
            id="score-container"
          >
            <div className="text-center space-y-8 p-8">
              <motion.div
                initial={{ y: -50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2, duration: 0.5 }}
              >
                <h2 className="text-4xl md:text-6xl font-bold gradient-karaoke-text mb-4">
                  Parabéns!
                </h2>
                <p className="text-xl text-muted-foreground">
                  {song.title} - {song.artist}
                </p>
              </motion.div>

              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.4, duration: 0.7, type: "spring" }}
                className="relative"
              >
                <div className="text-8xl md:text-9xl font-bold gradient-karaoke-text">
                  {score}
                </div>
                <div className="flex items-center justify-center gap-2 mt-4">
                  {[...Array(5)].map((_, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.6 + i * 0.1 }}
                    >
                      <Star
                        className={`w-8 h-8 ${
                          i < Math.floor(score / 20)
                            ? "fill-primary text-primary"
                            : "text-muted-foreground"
                        }`}
                      />
                    </motion.div>
                  ))}
                </div>
              </motion.div>

              <motion.div
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.8, duration: 0.5 }}
              >
                <p className="text-2xl font-semibold text-foreground">
                  {score >= 90
                    ? "🎉 Performance Incrível!"
                    : score >= 80
                    ? "🌟 Muito Bem!"
                    : "👏 Bom trabalho!"}
                </p>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
