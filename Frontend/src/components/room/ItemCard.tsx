import React from 'react';
import type { Item } from '../../types';
import { useStorage } from '../../contexts/StorageContext';

export function ItemCard({ item }: { item: Item }) {
  const { categories, tags } = useStorage();
  const category = categories.find((c) => c.id === item.categoryId);
  const itemTags = item.tags.map((id) => tags.find((t) => t.id === id)?.name ?? id);
  return (
    <div className="rounded-2xl border border-gray-200/80 bg-white p-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h4 className="font-medium text-gray-900">{item.name}</h4>
        <span className="shrink-0 rounded-full bg-mint-50 px-2 py-0.5 text-xs text-mint-700">
          {item.quantity} {item.unit || '件'}
        </span>
      </div>
      {item.description && <p className="mt-1 text-xs text-gray-500">{item.description}</p>}
      <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
        {category && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">{category.name}</span>}
        {item.brand && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">{item.brand}</span>}
        {item.price ? <span className="rounded-full bg-yellow-50 px-2 py-0.5 text-yellow-700">¥{item.price.toFixed(2)}</span> : null}
        {itemTags.map((name, i) => (
          <span key={i} className="rounded-full bg-pink-50 px-2 py-0.5 text-pink-600">{name}</span>
        ))}
      </div>
    </div>
  );
}
