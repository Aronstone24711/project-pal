/** Counts how many different visitors are connected right now from a Supabase presence state. */
export const countPresence = (state: Record<string, unknown[]> | null | undefined): number =>
  state ? Object.values(state).filter((metas) => Array.isArray(metas) && metas.length > 0).length : 0;
