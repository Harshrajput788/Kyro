import { useCallback } from "react";

import { useSocket } from "@/provider/SocketProvider";
import { useAppDispatch, useAppSelector } from "@/store/hook";

import {
    clearCall,
    setCallError,
    setOutgoingCall,
} from "@/store/call/call.slice";

import type { CallType } from "@/types/call.types";

interface InitiateCallParams {
    conversationId: number;
    receiverId: number;
    callType: CallType;
}

export function useInitiateCall() {
    const { socket, isConnected } = useSocket();
    const dispatch = useAppDispatch();

    const callStatus = useAppSelector(
        (state) => state.call.callStatus
    );

    const initiateCall = useCallback(
        ({ conversationId, receiverId, callType }: InitiateCallParams) => {
            if (!isConnected) {
                dispatch(setCallError("Socket is not connected."));
                return;
            }

            if (callStatus !== "IDLE") {
                dispatch(setCallError("Another call is already active."));
                return;
            }

            if (
                !Number.isInteger(conversationId) ||
                !Number.isInteger(receiverId) ||
                conversationId <= 0 ||
                receiverId <= 0
            ) {
                dispatch(setCallError("Invalid conversation or receiver."));
                return;
            }

            dispatch(setOutgoingCall({ receiverId, callType }));

            socket.emit("call:initiate", {
                conversationId,
                receiverId,
                callType,
            });
        },
        [callStatus, dispatch, isConnected, socket]
    );

    const cancelOutgoingCall = useCallback(() => {
        dispatch(clearCall());
    }, [dispatch]);

    return {
        initiateCall,
        cancelOutgoingCall,
    };
}