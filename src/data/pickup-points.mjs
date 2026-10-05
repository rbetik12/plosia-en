// Pickup points. hours: null means a parcel locker, open 24/7.
export const PICKUP_POINTS = [
  { id: 'msk-pokrovka', city: 'Moscow', type: 'shop', title: 'Plosia Store', address: '17 Pokrovka St.', hours: { open: '10:00', close: '21:00' } },
  { id: 'msk-leninsky', city: 'Moscow', type: 'pvz', title: 'Pickup point “Cat House”', address: '52 Leninsky Ave.', hours: { open: '09:00', close: '22:00' } },
  { id: 'msk-sokol', city: 'Moscow', type: 'pvz', title: 'Pickup point “Purr Market”', address: '74 Leningradsky Ave.', hours: { open: '10:00', close: '20:00' } },
  { id: 'spb-nevsky', city: 'Saint Petersburg', type: 'shop', title: 'Plosia Store', address: '88 Nevsky Ave.', hours: { open: '10:00', close: '21:00' } },
  { id: 'spb-marata', city: 'Saint Petersburg', type: 'pvz', title: 'Pickup point “Cat & Dog”', address: '12 Marata St.', hours: { open: '09:00', close: '21:00' } },
  { id: 'kzn-bauman', city: 'Kazan', type: 'pvz', title: 'Pickup point “Tail”', address: '44 Baumana St.', hours: { open: '10:00', close: '20:00' } },
  { id: 'kzn-koltso', city: 'Kazan', type: 'locker', title: 'Plosia Parcel Locker', address: 'Koltso Mall, 1st floor', hours: null },
  { id: 'nsk-krasny', city: 'Novosibirsk', type: 'locker', title: 'Plosia Parcel Locker', address: '101 Krasny Ave.', hours: null },
  { id: 'nsk-lenina', city: 'Novosibirsk', type: 'pvz', title: 'Pickup point “Paws”', address: '21 Lenina St.', hours: { open: '09:00', close: '21:00' } },
  { id: 'ekb-vainera', city: 'Yekaterinburg', type: 'pvz', title: 'Pickup point “Siberian Cat”', address: '15 Vainera St.', hours: { open: '10:00', close: '21:00' } },
];
