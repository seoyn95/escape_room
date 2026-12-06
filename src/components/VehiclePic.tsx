import type { VehicleId } from '../../shared/types';
import { TOKENS } from '../../shared/vocabulary';
import { PICTURES } from '../content/images';
import { VEHICLE_SPRITE_INDEX } from '../content/labels';

export function VehiclePic({ vehicle, width = 70 }: { vehicle: VehicleId; width?: number }) {
  const height = Math.round(width * (78 / 82));
  const index = VEHICLE_SPRITE_INDEX[vehicle];
  return (
    <span
      role="img"
      aria-label={TOKENS[vehicle].meaning}
      style={{
        display: 'inline-block',
        flexShrink: 0,
        width,
        height,
        backgroundImage: `url(${PICTURES.vehicles})`,
        backgroundSize: `${width * 4}px ${width * 2}px`,
        backgroundPosition: `${-index * width}px ${-(43 / 82) * width}px`,
        backgroundRepeat: 'no-repeat',
      }}
    />
  );
}
