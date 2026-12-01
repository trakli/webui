export interface TransactionSuggestion {
  amount: number | null;
  currency: string | null;
  type: 'income' | 'expense' | null;
  party: string | null;
  wallet: string | null;
  category: string | null;
  description: string | null;
  date: string | null;
  confidence: number;
  document_type: string | null;
  party_id?: number | null;
  category_id?: number | null;
  wallet_id?: number | null;
  skip?: boolean;
  matched_rules?: MatchedImportRule[];
  note_applied?: boolean;
  id?: string;
  edited_by?: 'user' | 'assistant' | null;
}

export type ImportRuleKind =
  | 'party_alias'
  | 'category_hint'
  | 'wallet_hint'
  | 'skip'
  | 'instruction';
export type ImportMatchField = 'description' | 'counterparty' | 'any';
export type ImportMatchMode = 'contains' | 'exact' | 'starts_with';
export type ImportRuleTarget = 'party' | 'category' | 'wallet';

export interface MatchedImportRule {
  rule_id: string;
  kind: ImportRuleKind;
  pattern: string | null;
  target_name: string | null;
}

export interface ImportRuleInput {
  kind: ImportRuleKind;
  match_field?: ImportMatchField | null;
  match_mode?: ImportMatchMode | null;
  pattern?: string | null;
  target_type?: ImportRuleTarget | null;
  target_id?: number | null;
  instruction?: string | null;
  active?: boolean;
}

export interface ImportRule extends ImportRuleInput {
  id: string;
  hits: number;
  last_used_at: string | null;
  source_session_id: number | null;
  created_at: string;
}

export interface ProposedImportRule extends ImportRuleInput {
  target_name: string | null;
  matches: number;
}

export interface DuplicateMatch {
  transaction_id: number;
  match_type: 'exact' | 'near' | 'similar';
  confidence: number;
  transaction_amount: number | null;
  transaction_description: string | null;
  transaction_date: string | null;
  transaction_type: string | null;
}

export interface SuggestionWithDuplicate
  extends Omit<TransactionSuggestion, 'party_id' | 'category_id' | 'wallet_id'> {
  duplicate: DuplicateMatch | null;
  status: 'pending' | 'accepted' | 'rejected';
  edited: boolean;
  index: number;
  wallet_id: number | null;
  party_id: number | null;
  category_id: number | null;
}

export interface ImportSession {
  id: number;
  file_name: string;
  file_type: string;
  document_type: string | null;
  notes?: string | null;
  conversation_id?: number | null;
  processor: string;
  status:
    | 'analyzing'
    | 'extracting'
    | 'enriching'
    | 'checking'
    | 'ready'
    | 'confirmed'
    | 'failed'
    | 'expired';
  suggestions: Array<TransactionSuggestion & { duplicate: DuplicateMatch | null }>;
  revision?: number;
  metadata: Record<string, any> | null;
  created_at: string;
  updated_at: string;
}

export interface ConfirmPayload {
  session_id: number;
  accepted: Array<{
    index: number;
    wallet_id?: number;
    party_id?: number;
    category_id?: number;
    amount?: number;
    type?: 'income' | 'expense';
    description?: string;
    date?: string;
  }>;
  auto_create_wallets?: boolean;
  auto_create_parties?: boolean;
  auto_create_categories?: boolean;
  save_rules?: ImportRuleInput[];
}

export interface AutoCreateOptions {
  wallets: boolean;
  parties: boolean;
  categories: boolean;
}

export interface ConfirmResponse {
  created_count: number;
  errors: string[];
}

export interface SuggestionChange {
  ids: string[];
  set: Partial<
    Pick<
      TransactionSuggestion,
      'amount' | 'type' | 'description' | 'date' | 'wallet_id' | 'party_id' | 'category_id' | 'skip'
    >
  >;
}

export interface ImportConversationMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string | null;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  result: { source: string; blocks: Record<string, unknown>[] } | null;
  progress: string[];
  error: string | null;
  language: string | null;
  created_at: string | null;
  completed_at: string | null;
}

export interface ImportConversation {
  id: number | null;
  messages: ImportConversationMessage[];
}

export interface UndoChangeResult {
  restored: string[];
  kept: string[];
  revision: number;
}
