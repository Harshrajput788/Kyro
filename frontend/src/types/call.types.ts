export type CallType = "AUDIO" | "VIDEO";

export type CallStatus =
    | "IDLE"
    | "OUTGOING"
    | "INCOMING"
    | "CONNECTING"
    | "CONNECTED"
    | "ENDED";

export interface IncomingCall {
    callId: string;
    conversationId: number;
    callerId: number;
    callType: CallType;
}

export interface OutgoingCall {
    callId: string;
    receiverId: number;
    callType: CallType;
}

export interface CallOfferPayload {
    callId: string;
    offer: RTCSessionDescriptionInit;
}

export interface CallAnswerPayload {
    callId: string;
    answer: RTCSessionDescriptionInit;
}

export interface CallIceCandidatePayload {
    callId: string;
    candidate: RTCIceCandidateInit;
}