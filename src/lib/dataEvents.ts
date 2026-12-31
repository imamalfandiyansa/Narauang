export type DataEventDomain =
  | 'transactions'
  | 'wallets'
  | 'categories'
  | 'preferences'
  | 'gamification'
  | 'debts'
  | 'subscriptions'
  | 'all';

type DataEventListener = (domain: DataEventDomain) => void;

const listeners = new Set<DataEventListener>();

export function emitDataChanged(domain: DataEventDomain = 'all'): void {
  for (const listener of listeners) {
    listener(domain);
  }
}

export function subscribeDataChanged(listener: DataEventListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
