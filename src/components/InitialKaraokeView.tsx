import { MusicFolderUpload } from "@/components/MusicFolderUpload";
import { Input } from "@/components/ui/input";
import { Mic2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MusicJsonFileUpload } from "./MusicJsonFileUpload";

export const InitialKaraokeView = ({
    handleDirectorySelected,
    availableFileNames,
    manualSongInput,
    handleAddSongFromUrl,
    onMusicChange,
    handleAddManualSong,
    setFileJsonHandle,
    fileJsonHandle,
    isLoadingMusic
}) => {
    const musicContent = fileJsonHandle?.data?.[manualSongInput]?.split(";")
    const musicArtist = musicContent?.[1]
    const musicName = musicContent?.[2]

    return (
        <>
            <header className="border-b border-border bg-card/30 backdrop-blur-sm sticky top-0 z-10">
                <div className="container mx-auto px-4 py-6">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full gradient-karaoke flex items-center justify-center">
                            <Mic2 className="w-6 h-6 text-white" />
                        </div>
                        <h1 className="font-display text-3xl font-bold gradient-karaoke-text">
                            Karaoke Pro
                        </h1>
                    </div>
                </div>
            </header>

            <main className="container mx-auto py-16 flex">
                <div className="w-75">
                    <MusicFolderUpload
                        onDirectorySelected={handleDirectorySelected}
                        fileCount={availableFileNames.length}
                        onUrlAdded={handleAddSongFromUrl}
                    />
                </div>
                <div className="w-75 ml-12">
                    <MusicJsonFileUpload setFileJsonHandle={setFileJsonHandle} fileJsonHandle={fileJsonHandle} />
                </div>
            </main>

            <div className="fixed bottom-8 right-8 z-50">
                <div className="flex flex-col bg-card border border-border rounded-lg shadow-lg p-4 flex items-center gap-2">
                    <div className="w-full">
                        {musicArtist && <p className="text-sm">{musicArtist}</p>}
                        {musicName && <p className="text-sm mb-1">{musicName}</p>}
                    </div>
                    <div className="flex">
                        <Input
                            type="text"
                            id="field-karaoke-view"
                            placeholder="Código da musica ..."
                            value={manualSongInput}
                            onChange={onMusicChange}
                            onKeyDown={(e) => manualSongInput.trim() && !isLoadingMusic && e.key === "Enter" && handleAddManualSong()}
                            className="w-64 mr-3"
                            disabled={isLoadingMusic}
                        />
                        <Button
                            size="icon"
                            onClick={handleAddManualSong}
                            disabled={!manualSongInput.trim() || isLoadingMusic}
                            className="shrink-0"
                        >
                            <Plus className="w-5 h-5" />
                        </Button>
                    </div>
                </div>
            </div>
        </>
    );
};
