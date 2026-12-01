import type { ImportRule, ImportRuleInput } from '~/types/import';
import { extractResponseData } from './apiHelpers';

const importRulesApi = {
  async list(): Promise<ImportRule[]> {
    const api = useApi();
    const response = await api<unknown>('/import-rules');
    return extractResponseData<ImportRule[]>(response, []);
  },

  async create(rule: ImportRuleInput): Promise<ImportRule> {
    const api = useApi();
    const response = await api<unknown>('/import-rules', { method: 'POST', body: rule });
    return extractResponseData(response, {} as ImportRule);
  },

  async update(id: string, changes: Partial<ImportRuleInput>): Promise<ImportRule> {
    const api = useApi();
    const response = await api<unknown>(`/import-rules/${id}`, { method: 'PUT', body: changes });
    return extractResponseData(response, {} as ImportRule);
  },

  async remove(id: string): Promise<void> {
    const api = useApi();
    await api(`/import-rules/${id}`, { method: 'DELETE' });
  }
};

export default importRulesApi;
export { importRulesApi };
