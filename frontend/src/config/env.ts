const API_URL= import.meta.env.VITE_API_URL;

if(!API_URL){
    throw new Error("VITA_API_URL is missing");
}

export const  env = {
    API_URL
}