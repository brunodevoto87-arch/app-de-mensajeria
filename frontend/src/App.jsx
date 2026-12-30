import {useState} from "react";
import { useAuth } from './context/AuthContext.jsx';
import AuthPage from './pages/AuthPage.jsx';
import ConversationList from "./components/ConversationList.jsx";
import ChatWindow from "./components/ChatWindow.jsx";
import "./App.css";

export default function App() {
  const { user, loading, logout } = useAuth();
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  if (loading) return <p>Cargando sesión...</p>;
  if (!user) return <AuthPage />;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <strong>{user.displayName}</strong> <span>@{user.username}</span>
        </div>
        <button type="button" onClick={logout}>
          Cerrar sesion
        </button>
      </header>

      <div className="workspace">
        <ConversationList
          currentUserId={user.id}
          activeConversationId={activeConversationId}
          onSelectConversation={setActiveConversationId}
          refreshTrigger={refreshTrigger} 
        />
        <ChatWindow
          conversationId={activeConversationId}
          currentUserId={user.id}
          onMessageSent={() => setRefreshTrigger((n) => n + 1)}
        />
      </div>
    </div>
  );
}