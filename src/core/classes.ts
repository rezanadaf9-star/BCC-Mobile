// Class numbers: Nursery=-3, LKG=-2, UKG=-1, then 1..12 (same as the website).
const L: Record<string, string> = { '-3': 'Nursery', '-2': 'LKG', '-1': 'UKG' };
export const classLabel = (n: number) => L[String(n)] ?? `Class ${n}`;
