export interface TownInfo {
  id: string;
  name: string;
  /** True once real project data exists for the town. */
  pipeline: boolean;
}

export const TOWNS: TownInfo[] = [
  { id: "shelton", name: "Shelton", pipeline: true },
  { id: "stamford", name: "Stamford", pipeline: false },
  { id: "norwalk", name: "Norwalk", pipeline: false },
  { id: "fairfield", name: "Fairfield", pipeline: false },
  { id: "greenwich", name: "Greenwich", pipeline: false },
];

export function getTown(id: string): TownInfo | undefined {
  return TOWNS.find((t) => t.id === id);
}
