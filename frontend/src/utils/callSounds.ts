type CallSoundType = "INCOMING" | "OUTGOING";

const sounds = {
    INCOMING: new Audio("/sounds/incoming-call.mp3"),
    OUTGOING: new Audio("/sounds/outgoing-call.mp3"),
};

sounds.INCOMING.loop = true;
sounds.OUTGOING.loop = true;

export function playCallSound(type: CallSoundType) {
    stopCallSound();

    const audio = sounds[type];

    audio.currentTime = 0;

    audio.play().catch((error) => {
        console.warn("Unable to play call ringtone:", error);
    });
}

export function stopCallSound() {
    Object.values(sounds).forEach((audio) => {
        audio.pause();
        audio.currentTime = 0;
    });
}