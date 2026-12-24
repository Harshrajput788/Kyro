import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type {
    CallStatus,
    CallType,
    IncomingCall,
} from "@/types/call.types";

interface CallState {
    callId: string | null;
    callStatus: CallStatus;
    callType: CallType | null;
    peerUserId: number | null;
    incomingCall: IncomingCall | null;
    error: string | null;
}

const initialState: CallState = {
    callId: null,
    callStatus: "IDLE",
    callType: null,
    peerUserId: null,
    incomingCall: null,
    error: null,
};

const callSlice = createSlice({
    name: "call",
    initialState,
    reducers: {
        setOutgoingCall: (
            state,
            action: PayloadAction<{
                receiverId: number;
                callType: CallType;
            }>
        ) => {
            state.callStatus = "OUTGOING";
            state.peerUserId = action.payload.receiverId;
            state.callType = action.payload.callType;
            state.error = null;
        },

        setIncomingCall: (
            state,
            action: PayloadAction<IncomingCall>
        ) => {
            state.incomingCall = action.payload;
            state.callId = action.payload.callId;
            state.callType = action.payload.callType;
            state.peerUserId = action.payload.callerId;
            state.callStatus = "INCOMING";
            state.error = null;
        },

        setCallId: (state, action: PayloadAction<string>) => {
            state.callId = action.payload;
        },

        setCallStatus: (
            state,
            action: PayloadAction<CallStatus>
        ) => {
            state.callStatus = action.payload;
        },

        setCallError: (state, action: PayloadAction<string>) => {
            state.error = action.payload;
        },

        clearCall: () => initialState,
    },
});

export const {
    setOutgoingCall,
    setIncomingCall,
    setCallId,
    setCallStatus,
    setCallError,
    clearCall,
} = callSlice.actions;

export default callSlice.reducer;