import type {
  ImportSession,
  ConfirmPayload,
  ConfirmResponse,
  ImportConversation,
  ImportConversationMessage,
  SuggestionChange,
  UndoChangeResult
} from '~/types/import';
import { extractResponseData } from './apiHelpers';

const importsApi = {
  async analyze(file: File, documentType?: string, notes?: string): Promise<ImportSession> {
    const api = useApi();

    const formData = new FormData();
    formData.append('file', file);
    if (documentType) {
      formData.append('document_type', documentType);
    }
    if (notes) {
      formData.append('notes', notes);
    }

    const response = await api<{ data: ImportSession }>('/import/analyze', {
      method: 'POST',
      body: formData
    });

    return extractResponseData(response, {} as ImportSession);
  },

  async confirm(payload: ConfirmPayload): Promise<ConfirmResponse> {
    const api = useApi();

    const response = await api<{ data: ConfirmResponse }>('/import/confirm', {
      method: 'POST',
      body: payload
    });

    return extractResponseData(response, { created_count: 0, errors: [] });
  },

  async getSessions(): Promise<ImportSession[]> {
    const api = useApi();

    const response = await api<{ data: ImportSession[] }>('/import/sessions');

    return extractResponseData(response, []);
  },

  async getSession(id: number): Promise<ImportSession> {
    const api = useApi();

    const response = await api<{ data: ImportSession }>(`/import/sessions/${id}`);

    return extractResponseData(response, {} as ImportSession);
  },

  async getSessionIfChanged(id: number, revision: number): Promise<ImportSession | null> {
    const api = useApi();

    const response = await api<{ data: ImportSession | { changed: false; revision: number } }>(
      `/import/sessions/${id}?since_revision=${revision}`
    );
    const data = extractResponseData<ImportSession | { changed: false } | null>(response, null);

    return data && !('changed' in data) ? data : null;
  },

  async updateSuggestions(id: number, changes: SuggestionChange[], revision?: number) {
    const api = useApi();

    const response = await api<{ data: { revision: number } }>(
      `/import/sessions/${id}/suggestions`,
      { method: 'PATCH', body: { changes, ...(revision != null ? { revision } : {}) } }
    );

    return extractResponseData(response, { revision: revision ?? 0 });
  },

  async getConversation(sessionId: number): Promise<ImportConversation> {
    const api = useApi();

    const response = await api<{ data: ImportConversation }>(
      `/import/sessions/${sessionId}/conversation`
    );

    return extractResponseData(response, { id: null, messages: [] });
  },

  async ask(sessionId: number, content: string): Promise<ImportConversationMessage> {
    const api = useApi();

    const response = await api<{ data: ImportConversationMessage }>(
      `/import/sessions/${sessionId}/conversation/messages`,
      { method: 'POST', body: { content } }
    );

    return extractResponseData(response, {} as ImportConversationMessage);
  },

  async undoChange(sessionId: number, replyId: number, change: number): Promise<UndoChangeResult> {
    const api = useApi();

    const response = await api<{ data: UndoChangeResult }>(
      `/import/sessions/${sessionId}/replies/${replyId}/changes/${change}/undo`,
      { method: 'POST' }
    );

    return extractResponseData(response, { restored: [], kept: [], revision: 0 });
  },

  async deleteSession(id: number): Promise<void> {
    const api = useApi();

    await api(`/import/sessions/${id}`, { method: 'DELETE' });
  }
};

export default importsApi;
export { importsApi };
