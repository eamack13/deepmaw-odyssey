// What a Facet is made of (docs/worlds/refraction.md, section 8). The generator fills it; worlds read it.
export interface Atmos { palette: string; hour: string; weather: string; light: string; mode: string; grain: string }
export interface FacetPlan {
  n: number; frame: string; verb: string; missing: string; /** the rules this Facet plays by (mutators.ts) */ muts: string[];
  seed: number; atmos: Atmos; /** Deep stage id → the seed its pieces are dealt with */ chunks: Record<string, number>;
  /** three things that are different about people (bends.ts) */ bends: string[]; anomaly: string | null;
}
