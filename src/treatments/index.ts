import type { TreatmentId } from '../config/template';
import type { Treatment } from './types';
import { pixelTreatment } from './pixel';
import { softTreatment } from './soft';
import { detailedTreatment } from './detailed';

export function makeTreatment(id: TreatmentId): Treatment {
  switch (id) {
    case 'pixel': return pixelTreatment();
    case 'soft': return softTreatment();
    case 'detailed': return detailedTreatment();
  }
}
