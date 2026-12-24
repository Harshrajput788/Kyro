import { randomUUID } from "node:crypto";
import type { CallType } from "../types/call.types.js";

interface ActiveCall {
    callId: string;
    conversationId: number;
    callerId: number;
    receiverId: number;
    callType: CallType;
    status: "RINGING" | "ACCEPTED";
    createdAt: number;
}

const activeCalls = new Map<string, ActiveCall>();

export const callService = {
    createCall(data:{
        conversationId:number,
        callerId:number,
        receiverId:number,
        callType:CallType
    }):ActiveCall{
        const call:ActiveCall = {
            callId:randomUUID(),
            ...data,
            status:"RINGING",
            createdAt:Date.now()
        }

        activeCalls.set(call.callId,call);

        return call;
    },
    getCall(callId:string){
        return activeCalls.get(callId);
    },
    acceptCall(callId:string,userId:number){
        const call = activeCalls.get(callId);

        if(!call||call.receiverId!==userId||call.status!=="RINGING"){
            return null;
        }

        call.status = "ACCEPTED";
        return call;
    },
    endCall(callId: string, userId: number) {
        const call = activeCalls.get(callId);

        if (!call || (call.callerId !== userId && call.receiverId !== userId)) {
            return null;
        }

        activeCalls.delete(callId);
        return call;
    },
}