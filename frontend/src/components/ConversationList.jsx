import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../api/client';

export default function ConversationList({
  currentUserId,
  activeConversationId,
  onSelectConversation,
  refreshTrigger,
}) {
  const [conversations, setConversations] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [groupTitle, setGroupTitle] = useState('');
  const [groupMembers, setGroupMembers] = useState([]);
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    const [convData, usersData] = await Promise.all([
      apiFetch('/api/conversations'),
      apiFetch('/api/users').catch(() => ({ users: [] })),
    ]);
    const list = usersData.users ?? usersData ?? [];
    return {
      conversations: convData.conversations ?? [],
      users: Array.isArray(list) ? list.filter((u) => u.id !== currentUserId) : [],
    };
  }, [currentUserId]);

  const updateData = useCallback(({ conversations: nextConversations, users: nextUsers }) => {
    setError('');
    setConversations(nextConversations);
    setUsers(nextUsers);
  }, []);

  useEffect(() => {
    let active = true;
    loadData()
      .then((data) => {
        if (active) updateData(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadData, refreshTrigger, updateData]);

  async function handleStartDm(e) {
    e.preventDefault();
    if (!selectedUserId) return;
    setError('');
    try {
      const { conversation } = await apiFetch('/api/conversations', {
        method: 'POST',
        body: { recipientId: selectedUserId, isGroup: false },
      });
      setSelectedUserId('');
      updateData(await loadData());
      onSelectConversation(conversation.id);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateGroup(e) {
    e.preventDefault();
    if (!groupTitle.trim() || groupMembers.length < 2) return;
    setError('');
    try {
      const { conversation } = await apiFetch('/api/conversations', {
        method: 'POST',
        body: {
          isGroup: true,
          title: groupTitle.trim(),
          participantIds: groupMembers,
        },
      });
      setGroupTitle('');
      setGroupMembers([]);
      setIsCreatingGroup(false);
      updateData(await loadData());
      onSelectConversation(conversation.id);
    } catch (err) {
      setError(err.message);
    }
  }

  function toggleGroupMember(id) {
    setGroupMembers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function getConversationTitle(conv) {
    if (conv.isGroup) return conv.title || 'Grupo sin título';
    const other = conv.members?.find((m) => m.id !== currentUserId);
    return other?.displayName || other?.username || 'Chat directo';
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2>Chats</h2>
        <button type="button" onClick={() => setIsCreatingGroup((v) => !v)}>
          {isCreatingGroup ? 'Cancelar' : 'Nuevo grupo'}
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}

      {!isCreatingGroup ? (
        <form onSubmit={handleStartDm} className="dm-form">
          <select
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
          >
            <option value="">Nuevo chat directo...</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.displayName} (@{u.username})
              </option>
            ))}
          </select>
          <button type="submit" disabled={!selectedUserId}>
            Abrir
          </button>
        </form>
      ) : (
        <form onSubmit={handleCreateGroup} className="group-form">
          <input
            type="text"
            placeholder="Nombre del grupo"
            value={groupTitle}
            onChange={(e) => setGroupTitle(e.target.value)}
            required
          />
          <div className="group-members">
            {users.map((u) => (
              <label key={u.id}>
                <input
                  type="checkbox"
                  checked={groupMembers.includes(u.id)}
                  onChange={() => toggleGroupMember(u.id)}
                />
                {u.displayName}
              </label>
            ))}
          </div>
          <button type="submit" disabled={!groupTitle.trim() || groupMembers.length < 2}>
            Crear grupo (mín. 2 más)
          </button>
        </form>
      )}

      {loading ? (
        <p>Cargando conversaciones...</p>
      ) : conversations.length === 0 ? (
        <p>Todavía no tenés conversaciones.</p>
      ) : (
        <ul className="conversation-list">
          {conversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            return (
              <li key={conv.id}>
                <button
                  type="button"
                  className={isActive ? 'active' : ''}
                  onClick={() => onSelectConversation(conv.id)}
                >
                  <strong>{getConversationTitle(conv)}</strong>
                  <span>{conv.lastMessage?.content || 'Sin mensajes todavía'}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}