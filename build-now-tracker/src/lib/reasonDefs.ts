/** Plain-language meaning of each reason code, matching the keyword detector in scripts/lib/reasons.ts. */
export const REASON_DEFS: Record<string, string> = {
  "Parking": "Sentences that mention parking.",
  "Noise / nuisance": "Noise, odor, glare, light pollution or other nuisance.",
  "Traffic / road safety": "Traffic, road safety, sight lines, intersections, congestion or speed.",
  "Density / scale": "Density, size, height, massing, or a project called too large or too many homes.",
  "Neighborhood character": "Character of the neighborhood, compatibility, or a project called out of place.",
  "Wetlands / environment": "Wetlands, watercourses, flooding, habitat, trees or other environmental effects.",
  "Drainage / stormwater": "Drainage, stormwater, runoff, erosion or retention.",
  "Sewer / water capacity": "Sewer or WPCA capacity, water supply or pressure, septic.",
  "Emergency services / schools": "Schools, fire, police, ambulance or emergency access.",
  "Consistency with plan / regulations": "Consistency with the plan of conservation and development or the zoning regulations.",
  "Affordable housing": "Affordable housing, 8-30g or area median income.",
  "Incomplete or procedural": "Missing or incomplete materials, notice, statutory time frames.",
  "Other board finding": "A reason the board stated that fits none of the other categories.",
};
export const reasonDefinition = (code: string) => REASON_DEFS[code] ?? "A reason matched by keyword in the minutes.";
