import React, { useState } from 'react';
import { Eye, MapPin, Package } from 'lucide-react';
import { useStorage } from '../../contexts/StorageContext';
import { ItemCard } from './ItemCard';

export function DigitalTwinListView() {
  const { locations, rooms, storages, items } = useStorage();
  const [selectedLocation, setSelectedLocation] = useState<string | null>(locations[0]?.id ?? null);
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [selectedStorage, setSelectedStorage] = useState<string | null>(null);

  const summarize = (storageIds: string[]) => {
    const list = items.filter((item) => storageIds.includes(item.storageId));
    return {
      items: list.length,
      quantity: list.reduce((n, item) => n + item.quantity, 0),
      value: list.reduce((n, item) => n + (item.price || 0) * item.quantity, 0),
    };
  };
  const storageIdsInRooms = (roomIds: string[]) => storages.filter((s) => roomIds.includes(s.roomId)).map((s) => s.id);

  const column = 'min-h-0 overflow-y-auto border-gray-200/70 md:border-r';
  const header = 'sticky top-0 z-10 border-b border-gray-200/70 bg-gray-50/90 px-4 py-3 text-sm font-semibold text-gray-700 backdrop-blur';
  const row = (selected: boolean) =>
    `cursor-pointer px-4 py-3 transition-colors ${selected ? 'bg-mint-50 border-l-4 border-mint-400' : 'hover:bg-gray-50 border-l-4 border-transparent'}`;

  return (
    <div className="grid h-full min-h-0 grid-cols-1 overflow-y-auto md:grid-cols-4 md:overflow-hidden">
      <div className={column}>
        <div className={header}>地点</div>
        {locations.map((location) => {
          const roomIds = rooms.filter((r) => r.locationId === location.id).map((r) => r.id);
          const s = summarize(storageIdsInRooms(roomIds));
          return (
            <div key={location.id} className={row(selectedLocation === location.id)} onClick={() => { setSelectedLocation(location.id); setSelectedRoom(null); setSelectedStorage(null); }}>
              <h4 className="mb-1 font-medium text-gray-900">{location.name}</h4>
              <p className="text-xs text-gray-500">房间 {roomIds.length} · 物品 {s.items} · ¥{s.value.toFixed(0)}</p>
            </div>
          );
        })}
      </div>
      <div className={column}>
        <div className={header}>房间</div>
        {selectedLocation ? (
          rooms.filter((r) => r.locationId === selectedLocation).map((room) => {
            const s = summarize(storageIdsInRooms([room.id]));
            return (
              <div key={room.id} className={row(selectedRoom === room.id)} onClick={() => { setSelectedRoom(room.id); setSelectedStorage(null); }}>
                <h4 className="mb-1 font-medium text-gray-900">{room.name}</h4>
                <p className="text-xs text-gray-500">收纳 {storages.filter((st) => st.roomId === room.id).length} · 物品 {s.items}</p>
              </div>
            );
          })
        ) : (
          <div className="p-8 text-center text-sm text-gray-400"><MapPin className="mx-auto mb-2 h-10 w-10 opacity-50" />选择一个地点查看房间</div>
        )}
      </div>
      <div className={column}>
        <div className={header}>收纳位置</div>
        {selectedRoom ? (
          storages.filter((s) => s.roomId === selectedRoom).map((storage) => {
            const s = summarize([storage.id]);
            return (
              <div key={storage.id} className={row(selectedStorage === storage.id)} onClick={() => setSelectedStorage(storage.id)}>
                <h4 className="mb-1 font-medium text-gray-900">{storage.name}</h4>
                {storage.description && <p className="mb-1 text-xs text-gray-500">{storage.description}</p>}
                <p className="text-xs text-gray-500">物品 {s.items} · 数量 {s.quantity}</p>
              </div>
            );
          })
        ) : (
          <div className="p-8 text-center text-sm text-gray-400"><Package className="mx-auto mb-2 h-10 w-10 opacity-50" />选择一个房间查看收纳位置</div>
        )}
      </div>
      <div className="min-h-0 overflow-y-auto">
        <div className={header}>物品详情</div>
        {selectedStorage ? (
          <div className="space-y-2.5 p-4">
            {items.filter((item) => item.storageId === selectedStorage).map((item) => <ItemCard key={item.id} item={item} />)}
            {items.every((item) => item.storageId !== selectedStorage) && <p className="py-8 text-center text-sm text-gray-400">该收纳位置暂无物品</p>}
          </div>
        ) : (
          <div className="p-10 text-center text-gray-400"><Eye className="mx-auto mb-2 h-12 w-12 opacity-50" />选择收纳位置查看物品</div>
        )}
      </div>
    </div>
  );
}
