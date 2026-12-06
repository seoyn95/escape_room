// 화면에 쓰는 그림 파일 (public/images, 명세 17.4절). Figma 일러스트를 WebP로 줄인 것이다.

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

/** 배경 그림의 가로:세로 비율 (모두 941 x 1672 원본) */
export const SCENE_ASPECT = 941 / 1672;
