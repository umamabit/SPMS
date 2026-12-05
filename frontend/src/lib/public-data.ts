import { publicGet } from './server';
import type { Paged, Phase, Plot } from './types';

export interface PublicSociety { name: string; tagline?: string; description?: string; address?: string; city?: string; phone?: string; email?: string; masterPlanUrl?: string }
export interface MapPlot { id: string; plotNumber: string; status: 'AVAILABLE' | 'BOOKED' | 'UNAVAILABLE'; size: string; sizeUnit: string; category: string }
export interface MapBlock { id: string; name: string; plots: MapPlot[] }
export interface MapPhase { id: string; name: string; description?: string; blocks: MapBlock[] }

export const getSociety = () => publicGet<PublicSociety>('/society');
export const getPhases = () => publicGet<Phase[]>('/phases');
export const getFeatured = () => publicGet<Plot[]>('/featured');
export const getPlots = (q: Record<string, string | undefined>) => publicGet<Paged<Plot>>('/plots', q);
export const getPlot = (id: string) => publicGet<Plot>(`/plots/${id}`);

/** Whole society as phase → block → plots, for the master-plan map. */
export async function getSocietyMap(): Promise<MapPhase[]> {
  const phases = await getPhases();
  return Promise.all(
    phases.map(async (p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      blocks: await Promise.all(p.blocks.map(async (b) => ({ id: b.id, name: b.name, plots: await publicGet<MapPlot[]>(`/block-map/${b.id}`) }))),
    })),
  );
}

export function mapTotals(map: MapPhase[]) {
  const all = map.flatMap((p) => p.blocks.flatMap((b) => b.plots));
  return { total: all.length, available: all.filter((p) => p.status === 'AVAILABLE').length, booked: all.filter((p) => p.status === 'BOOKED').length };
}
