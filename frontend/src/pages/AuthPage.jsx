import {useState} from "react";
import {useAuth} from "../context/AuthContext.jsx";

export default function AuthPage(){
    const {login, register} = useAuth();
    const [isRegister, setIsRegister] = useState(false);
    const [email, setEmail] = useState("");
    const [username, setUsername] = useState("");
    const [displayName, setDisplayName] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(e){
        e.preventDefault();
        setError("");
        setSubmitting(true);

        try{
            if(isRegister){
                await register({email, username, displayName, password});
            }
            else{
                await login({email, password});
            }
        }
        catch(err){
            setError(err.message);
        }
        finally{
            setSubmitting(false);
        }
    }

    return(
        <main className="auth-container">
            <h1>{isRegister ? "Crear cuenta" : "Iniciar sesión"}</h1>
            <form onSubmit={handleSubmit} className="auth-form">
                <label>
                    Email
                    <input 
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)} 
                    required
                    />
                </label>
                {isRegister && (
                    <>
                        <label>
                            Usuario (username)
                            <input 
                            type="text"
                            value={username} 
                            onChange={(e) => setUsername(e.target.value)}
                            required
                            />
                        </label>

                        <label>
                            Nombre para mostrar
                            <input
                                type="text"
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                                required 
                                />
                        </label>
                    </>
                )}
                <label>
                    Contraseña
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required 
                     />
                </label>
                {error && <p className="auth-error">{error}</p>}
                <button type="submit" disabled={submitting}>
                    {submitting
                    ? "Cargando..."
                    : isRegister
                        ? "Registrarse"
                        : "Entrar"}
                </button>
            </form>
            <button
            type="button"
            className="auth-toggle"
            onClick={() => {
                setIsRegister((prev) => !prev);
                setError("");
            }}
            >
                {isRegister 
                    ? "¿Ya tenés cuenta? Inicia sesión"
                    : "¿No tenés cuenta? Registrate"}
            </button>
        </main>
    );
}