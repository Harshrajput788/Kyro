export type CallType = "AUDIO" | "VIDEO";

export interface CallInitiatePayload {
    conversationId: number;
    receiverId: number;
    callType: CallType;
}

export interface CallAcceptPayload {
    callId: string;
}

export interface CallRejectPayload {
    callId: string;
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

export interface CallEndPayload {
    callId: string;
}

export interface IncomingCallPayload {
    callId: string;
    conversationId: number;
    callerId: number;
    callType: CallType;
}

