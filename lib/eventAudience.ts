export function getStudentEventAudienceTargets(schoolLevel: string | null): Array<string | null> {
  return [
    null,
    "ALL",
    ...(schoolLevel === "UNIVERSITY" ? ["UNIVERSITY"] : []),
    ...(["HIGH", "MIDDLE"].includes(schoolLevel ?? "") ? ["HIGH_SCHOOL"] : []),
  ];
}

export function isEventAudienceEligible(targetAudience: string | null, schoolLevel: string | null): boolean {
  return getStudentEventAudienceTargets(schoolLevel).includes(targetAudience);
}
