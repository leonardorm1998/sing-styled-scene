export interface LyricLine {
  time: number;
  text: string;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  duration: number;
  coverUrl: string;
  code: string;
  videoUrl?: string;
}
