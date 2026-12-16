import React, { useEffect } from 'react';
import { Chips, SkeletonCard } from '../../ui/kit';
import type { ClassInfo } from '../../data/staff';
export function ClassPicker({ classes, value, onChange, loading }: { classes?: ClassInfo[]; value: number | null; onChange: (n: number) => void; loading?: boolean }) {
  useEffect(() => { if (value == null && classes?.length) onChange(classes[0].class_no); }, [classes, value, onChange]);
  if (loading) return <SkeletonCard lines={1} />; if (!classes?.length) return null;
  return <Chips value={String(value)} onChange={k => onChange(Number(k))} items={classes.map(c => ({ key: String(c.class_no), label: c.label }))} />;
}
