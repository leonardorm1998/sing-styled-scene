import { Song } from "@/types/song";
import { Play } from "lucide-react";
import { Card } from "@/components/ui/card";

interface SongCardProps {
  song: Song;
  onSelect: (song: Song) => void;
}

export const SongCard = ({ song, onSelect }: SongCardProps) => {
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <Card
      className="group relative overflow-hidden cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-xl bg-card border-border"
      onClick={() => onSelect(song)}
    >
      <div className="aspect-square relative">
        <img
          src={song.coverUrl}
          alt={song.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
          <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center transform scale-0 group-hover:scale-100 transition-transform duration-300">
            <Play className="w-8 h-8 text-primary-foreground fill-current ml-1" />
          </div>
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-display font-semibold text-lg truncate text-foreground">
          {song.title}
        </h3>
        <div className="flex items-center justify-between mt-1">
          <p className="text-sm text-muted-foreground truncate">{song.artist}</p>
          <span className="text-xs text-muted-foreground">
            {formatDuration(song.duration)}
          </span>
        </div>
      </div>
    </Card>
  );
};
