import { Song } from "@/types/song";

export const mockSongs: Song[] = [
  {
    id: "user-uploaded-test",
    code: "26000",
    title: "26000 - Teste Upload",
    artist: "Upload do Usuário",
    duration: 60,
    coverUrl: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=400&h=400&fit=crop",
    videoUrl: "/26000.mp4",
  },
  {
    id: "test-video",
    code: "test",
    title: "Teste de Vídeo",
    artist: "Exemplo",
    duration: 5,
    coverUrl: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=400&h=400&fit=crop",
    videoUrl: "/sample-video.mp4",
  },
  {
    id: "1",
    code: "1",
    title: "Bohemian Rhapsody",
    artist: "Queen",
    duration: 354,
    coverUrl: "https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=400&h=400&fit=crop",
  },
  {
    id: "2",
    code: "2",
    title: "Imagine",
    artist: "John Lennon",
    duration: 183,
    coverUrl: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=400&h=400&fit=crop",
  },
  {
    id: "3",
    code: "3",
    title: "Someone Like You",
    artist: "Adele",
    duration: 285,
    coverUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop",
  },
  {
    id: "4",
    code: "4",
    title: "Don't Stop Believin'",
    artist: "Journey",
    duration: 251,
    coverUrl: "https://images.unsplash.com/photo-1506157786151-b8491531f063?w=400&h=400&fit=crop",
  },
];
