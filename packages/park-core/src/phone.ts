const domesticPatterns = [
  /^(02)[ -]?([1-9][0-9]{2,3})[ -]?([0-9]{4})$/,
  /^(0(?:3[1-3]|4[1-4]|5[1-5]|6[1-4]))[ -]?([1-9][0-9]{2,3})[ -]?([0-9]{4})$/,
  /^(0(?:10|70))[ -]?([1-9][0-9]{3})[ -]?([0-9]{4})$/,
  /^(080)[ -]?([1-9][0-9]{2,3})[ -]?([0-9]{4})$/,
  /^(050[2-8])[ -]?([1-9][0-9]{3})[ -]?([0-9]{4})$/,
  /^(1[568][0-9]{2})[ -]?([0-9]{4})$/,
];

/** 완전한 한국 전화번호의 표기만 정리한다. 누락된 번호는 추정하지 않는다. */
export function formatFacilityPhone(value: string | null | undefined): { display: string; href: `tel:${string}` } | null {
  const input = value?.trim().replace(/[ \t]+/g, " ");
  if (!input) return null;
  const international = /^\+82[ -]?([1-9].*)$/.exec(input);
  // 국가번호가 명시된 국제 표기만 국내 번호 규칙으로 검사한다.
  const domestic = international ? `0${international[1]}` : input.replace(/^\((0[0-9]{1,3})\) ?/, "$1 ");
  for (const pattern of domesticPatterns) {
    const match = pattern.exec(domestic);
    if (!match) continue;
    const groups = match.slice(1);
    if (international) {
      const national = groups.join("").slice(1);
      return { display: `+82-${groups.join("-").slice(1)}`, href: `tel:+82${national}` };
    }
    return { display: groups.join("-"), href: `tel:${groups.join("")}` };
  }
  return null;
}
