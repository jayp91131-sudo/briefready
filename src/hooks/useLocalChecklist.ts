import { useEffect, useState } from 'react';
import { DeliverablesChecklistItem } from '../types';

const STORAGE_PREFIX = 'briefready_checklist_v1_';

function defaultItems(): DeliverablesChecklistItem[] {
  return [
    { id: 'chk-1', label: 'Client answers all high-priority clarification questions', checked: false },
    { id: 'chk-2', label: 'Approved sitemap & core page inventory signed off', checked: false },
    { id: 'chk-3', label: 'Responsive desktop, tablet & mobile design templates', checked: false },
    { id: 'chk-4', label: 'Verified copy, brand assets & photography received', checked: false },
    { id: 'chk-5', label: 'QA, accessibility review & launch checklist completed', checked: false },
  ];
}

export function useLocalChecklist(briefId: string) {
  const storageKey = `${STORAGE_PREFIX}${briefId}`;
  const [items, setItems] = useState<DeliverablesChecklistItem[]>(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return defaultItems();
  });

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setItems(parsed);
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setItems(defaultItems());
  }, [storageKey]);

  const persist = (next: DeliverablesChecklistItem[]) => {
    setItems(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  };

  const toggleItem = (id: string) => {
    persist(
      items.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item,
      ),
    );
  };

  const addItem = (label: string) => {
    const clean = label.trim();
    if (!clean) return;
    persist([
      ...items,
      { id: `chk-${Date.now().toString(36)}`, label: clean, checked: false },
    ]);
  };

  const removeItem = (id: string) => {
    persist(items.filter((item) => item.id !== id));
  };

  return { items, toggleItem, addItem, removeItem };
}
