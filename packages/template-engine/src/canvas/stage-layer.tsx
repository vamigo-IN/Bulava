'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { stageVeilColor, type StageLayer, type ThemeColors } from '@bulava/template-schema';
import { posesOf } from '../stage/camera';
import { loadedStageSet, loadStageSet } from '../stage/sets/load';
import type { StageSet } from '../stage/types';
import { stageVeil, StageView } from '../stage/view';

/** The set's box: the stage unit from the box's own size, as StageStyles gives the hero (a card carries no stage stylesheet). */
const BOX: CSSProperties = { position: 'absolute', inset: 0, overflow: 'hidden', containerType: 'size', ['--u' as string]: 'max(calc(100cqh / 800), calc(100cqw / 1200))' };

/**
 * A card's stage backdrop (docs/cards.md): the template's Signature set drawn still at a pose, under its words veil.
 * Its set loads on demand (sets/load.ts), so a card's page carries one set; until it has, the layer paints the veil's
 * colour and says so (`data-stage-pending`: a card's render frame waits for it). The first render is always that
 * placeholder, on the server and in the browser alike, so hydration matches. No filter, mask, blend, opacity or
 * `will-change` anywhere below it: they would flatten the set.
 */
export function StageLayerView({ layer, colors, monogram }: { layer: StageLayer; colors: ThemeColors; monogram: string }) {
  const [set, setSet] = useState<StageSet | null>(null);
  useEffect(() => {
    let live = true;
    // Sets are memoised by stage, palette, monogram and detail: a new palette object for the same colours is the same set.
    const ctx = { colors, monogram, detail: 'low' as const };
    const ready = loadedStageSet(layer.stage, ctx);
    if (ready) setSet(ready);
    else void loadStageSet(layer.stage, ctx).then((s) => live && setSet(s), () => undefined);
    return () => {
      live = false;
    };
  }, [layer.stage, colors, monogram]);
  if (!set || set.name !== layer.stage) return <div data-stage-pending="" aria-hidden="true" style={{ position: 'absolute', inset: 0, background: stageVeilColor(layer.stage, colors) }} />;
  return (
    <div aria-hidden="true" style={{ ...BOX, background: set.sky }}>
      <StageView set={set} colors={colors} mode="still" detail="low" pose={posesOf(set)[layer.pose]} />
      {layer.veil ? <div style={{ position: 'absolute', inset: 0, background: stageVeil(set, colors) }} /> : null}
    </div>
  );
}
