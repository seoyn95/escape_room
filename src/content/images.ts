
export const SCENES = {
  entrance: '/images/entrance.webp',
  door: '/images/door.webp',
  doorOpen: '/images/door-open.webp',
  room: '/images/room.webp',
  clock: '/images/clock.webp',
  bag: '/images/bag.webp',
  plant: '/images/plant.webp',
  chest: '/images/chest.webp',
  letterDesk: '/images/letter-desk.webp',
  keyScene: '/images/key-scene.webp',
  workshop: '/images/workshop.webp',
  recordRoom: '/images/record-room.webp',
  safe: '/images/safe.webp',
  exit: '/images/exit.webp',
  success: '/images/success.webp',
} as const;

export type SceneName = keyof typeof SCENES;

export const PICTURES = {
  openChest: '/images/open-chest.webp',
  device: '/images/device.webp',
  scroll: '/images/scroll.webp',
  radio: '/images/radio.webp',
  vehicles: '/images/vehicles.webp',
  key: '/images/key.webp',
} as const;

export const SCENE_ASPECT = 941 / 1672;
