import { useEffect, useMemo, useState } from "react";
import type { FacilityRepository } from "@map-apps/park-core";
import { createFacilitySearch, type FacilitySearchState } from "./facilitySearch.ts";

export function useNearbyFacilities(repository?: FacilityRepository) {
  const [result, setResult] = useState<FacilitySearchState>({ status: "idle", facilities: [] });
  const controller = useMemo(() => createFacilitySearch(repository, setResult), [repository]);
  useEffect(() => () => controller.cancel(), [controller]);
  return { result, controller };
}
