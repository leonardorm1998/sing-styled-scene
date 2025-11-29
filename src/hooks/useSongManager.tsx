import { useState } from "react";
import { Song } from "@/types/song";
import { useToast } from "@/hooks/use-toast";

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

interface UseSongManagerProps {
  directoryHandle: FSFileSystemDirectoryHandle | null;
  availableFileNames: string[];
  mockSongs: Song[];
  onAddToQueue: (song: Song) => void;
  fileJsonHandle?: { name: string | null; data: any };
}

const loadSongFromUrl = async (url: string): Promise<Song | null> => {
  try {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.crossOrigin = "anonymous";
    
    return new Promise<Song>((resolve, reject) => {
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
            
            const fileName = url.split('/').pop()?.replace(/\.[^/.]+$/, "") || "Música";
            
            resolve({
              id: `url-${Date.now()}`,
              code: fileName,
              title: fileName,
              artist: "Via URL",
              duration,
              coverUrl,
              videoUrl: url,
            });
          }
        };
        
        video.onerror = () => reject(new Error("Erro ao carregar vídeo"));
      };
      
      video.src = url;
    });
  } catch (error) {
    console.error('Error loading song from URL:', error);
    return null;
  }
};

export const useSongManager = ({
  directoryHandle,
  availableFileNames,
  mockSongs,
  onAddToQueue,
  fileJsonHandle
}: UseSongManagerProps) => {
  const [isLoadingMusic, setIsLoadingMusic] = useState(false);
  const [manualSongInput, setManualSongInput] = useState("");
  const { toast } = useToast();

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
                  let artist = "Arquivo Local"
                  let title = fileNameWithoutExt
                  let musicContent = fileJsonHandle?.data?.[fileNameWithoutExt]

                  let musicData = musicContent ? musicContent.split(';') : []

                  if (musicData?.length) {
                    title = musicData[2]
                    artist = musicData[1]
                  }

                  resolve({
                    id: `folder-${Date.now()}`,
                    code: fileNameWithoutExt,
                    title,
                    artist,
                    duration,
                    coverUrl,
                    videoUrl,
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
    setIsLoadingMusic(true)
    if (!manualSongInput.trim()) return;
    
    const searchTerm = manualSongInput.trim();

    // Then search in available file names (exact match without extension)
    const foundFileName = availableFileNames.find(name => {
      const nameWithoutExt = name.replace(/\.[^/.]+$/, "");

      // Exact match for both original case and lowercase
      return nameWithoutExt === searchTerm;
    });

    if (foundFileName) {
      // toast({
      //   title: "Carregando música...",
      //   description: "Por favor, aguarde",
      // });
      
      const song = await loadSongFromFile(foundFileName);

      if (song) {
        onAddToQueue(song);
        setManualSongInput("");
      } else {
        toast({
          title: "Erro ao carregar música",
          description: "Não foi possível processar o arquivo",
          variant: "destructive",
        });
      }
    } else {
      toast({
        title: "Música não encontrada",
        description: "Nenhuma música corresponde à sua busca",
        variant: "destructive",
      });
    }
    setIsLoadingMusic(false)
  };

  const handleAddSongFromUrl = async (url: string) => {
    toast({
      title: "Carregando música...",
      description: "Aguarde enquanto o vídeo é carregado",
    });

    const song = await loadSongFromUrl(url);
    
    if (song) {
      onAddToQueue(song);
      toast({
        title: "Música adicionada!",
        description: `${song.title} foi adicionada à fila`,
      });
    } else {
      toast({
        title: "Erro ao carregar",
        description: "Não foi possível carregar o vídeo desta URL",
        variant: "destructive",
      });
    }
  };

  const onMusicChange = (evt) => {
    const text = evt.target.value
    const parsedText = text.replace(/[^\d]/g, '')
    setManualSongInput(parsedText)
  }

  return {
    manualSongInput,
    setManualSongInput,
    handleAddManualSong,
    handleAddSongFromUrl,
    onMusicChange,
    isLoadingMusic
  };
};
