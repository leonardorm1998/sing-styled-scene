import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Upload, Folder } from "lucide-react";
import { Song } from "@/types/song";
import { Card } from "@/components/ui/card";

interface FileUploadProps {
  onFilesLoaded: (songs: Song[]) => void;
}

export const FileUpload = ({ onFilesLoaded }: FileUploadProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    const songs: Song[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.includes("mp4")) continue;

      const videoUrl = URL.createObjectURL(file);
      
      // Create a video element to get duration and generate thumbnail
      const video = document.createElement("video");
      video.preload = "metadata";
      
      await new Promise<void>((resolve) => {
        video.onloadedmetadata = () => {
          const duration = Math.floor(video.duration);
          
          // Generate thumbnail
          video.currentTime = 1; // Capture frame at 1 second
          const canvas = document.createElement("canvas");
          canvas.width = 400;
          canvas.height = 400;
          const ctx = canvas.getContext("2d");
          
          video.onseeked = () => {
            if (ctx) {
              ctx.drawImage(video, 0, 0, 400, 400);
              const coverUrl = canvas.toDataURL();
              
              // Extract filename without extension
              const fileName = file.name.replace(/\.[^/.]+$/, "");
              
              songs.push({
                id: `uploaded-${Date.now()}-${i}`,
                title: fileName,
                artist: "Arquivo Local",
                duration,
                coverUrl,
                videoUrl,
                lyrics: [], // Will use video subtitles
              });
            }
            resolve();
          };
        };
        video.src = videoUrl;
      });
    }

    onFilesLoaded(songs);
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <Card className="p-8 border-dashed border-2 border-border hover:border-primary transition-colors">
      <div className="flex flex-col items-center justify-center gap-4 text-center">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
          <Folder className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h3 className="font-display text-xl font-semibold mb-2">
            Adicionar Músicas do PC
          </h3>
          <p className="text-muted-foreground mb-4">
            Selecione uma pasta com arquivos .mp4
          </p>
        </div>
        <Button
          onClick={() => fileInputRef.current?.click()}
          size="lg"
          className="gap-2"
        >
          <Folder className="w-5 h-5" />
          Selecionar Pasta
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="video/mp4"
          {...({ webkitdirectory: "", directory: "" } as any)}
          onChange={handleFileSelect}
          className="hidden"
        />
        <p className="text-xs text-muted-foreground">
          Os arquivos ficarão disponíveis apenas durante esta sessão
        </p>
      </div>
    </Card>
  );
};
