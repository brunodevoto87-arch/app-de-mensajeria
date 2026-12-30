import "dotenv/config";

function required(name){
    const value = process.env[name];
    if(!value){
        throw new Error(`Falta la variable de entorno ${name}`);
    }
    return value;
}

export const env ={
    nodeEnv: process.env.NODE_ENV ?? "development",
    port: Number(process.env.PORT ?? 4000),
    clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5173',
    jwtSecret: required('JWT_SECRET'),
};