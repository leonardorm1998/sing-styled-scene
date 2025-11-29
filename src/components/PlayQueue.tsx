import { Button } from "@/components/ui/button";
import { Trash2, ListMusic, Plus } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { Input } from "./ui/input";
import { inputRef } from "@/refs/field-karaoke-queue";

export const PlayQueue = ({
    queue,
    onRemoveFromQueue,
    manualSongInput,
    handleAddManualSong,
    onMusicChange,
    isLoadingMusic
}) => {
    return (
        <div className="w-80 border-l border-border bg-card backdrop-blur-sm flex flex-col z-20">
            <div className="p-4 border-b border-border space-y-3">
                <h3 className="font-display text-lg font-semibold flex items-center gap-2">
                    <ListMusic className="w-5 h-5" />
                    Fila de Reprodução
                </h3>
                <p className="text-sm text-muted-foreground">
                    {queue.length} {queue.length === 1 ? "música" : "músicas"} na fila
                </p>
                <div className="flex gap-2">
                    <Input
                        type="text"
                        id="field-karaoke-queue"
                        placeholder="Código da musica ..."
                        value={manualSongInput}
                        onChange={onMusicChange}
                        onKeyDown={(e) => manualSongInput.trim() && !isLoadingMusic && e.key === "Enter" && handleAddManualSong()}
                        className="flex-1"
                        ref={inputRef}
                        disabled={isLoadingMusic}
                    />
                    <Button variant="outline" size="icon" onClick={handleAddManualSong} className="hover:bg-muted" disabled={!manualSongInput.trim() || isLoadingMusic}>
                        <Plus className="w-4 h-4" />
                    </Button>
                </div>
            </div>

            <ScrollArea className="flex-1 p-4">
                {queue.length > 0 ? (
                    <div className="space-y-2">
                        {queue.map((queueSong, index) => (
                            <Card key={`${queueSong.id}-${index}`}>
                                <div className="flex items-center gap-3 p-2">
                                    <div className="text-xs w-5 h-5 rounded bg-primary/10 flex items-center justify-center text-primary font-semibold flex-shrink-0">
                                        {index + 1}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-wrap text-[8px] font-medium truncate">{queueSong.title}</p>
                                        <p className="text-wrap text-[8px] text-muted-foreground truncate">{queueSong.artist}</p>
                                        <p className="text-wrap text-[8px] text-muted-foreground truncate">{queueSong.code}</p>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => onRemoveFromQueue(index)}
                                        className="flex-shrink-0 h-8 w-8 hover:bg-destructive/10 hover:text-destructive"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </div>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12">
                        <ListMusic className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                        <p className="text-sm text-muted-foreground">Nenhuma música na fila</p>
                    </div>
                )}
            </ScrollArea>
        </div>
    );
};
