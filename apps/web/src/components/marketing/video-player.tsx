'use client';

import { Player, type PlayerRef } from '@remotion/player';
import { useMemo, type RefObject } from 'react';
import { templateSampleContext, type TemplateDefinition } from '@bulava/template-schema';
import { TemplateVideo, templateVideoMetadata, type TemplateVideoProps } from '@bulava/video-engine';

/** A film template played live, muted and looping. `playerRef` lets the page pause it (the home page does while it is off screen). */
export function VideoPlayer({ definition, eventType, label, playerRef }: { definition: TemplateDefinition; eventType: string; label: string; playerRef?: RefObject<PlayerRef | null> }) {
  const props = useMemo<TemplateVideoProps>(
    () => ({ definition, context: templateSampleContext(definition, { typeKey: eventType, noPhotos: false }), customization: null, language: 'en', watermark: false, musicUrl: null }),
    [definition, eventType],
  );
  const meta = templateVideoMetadata(props);
  return (
    <Player
      ref={playerRef}
      component={TemplateVideo}
      inputProps={props}
      durationInFrames={meta.durationInFrames}
      // Start after the first fade-in so a paused/first frame is never blank.
      initialFrame={Math.min(meta.durationInFrames - 1, Math.round(meta.fps * 1.5))}
      fps={meta.fps}
      compositionWidth={meta.width}
      compositionHeight={meta.height}
      style={{ width: '100%', height: '100%' }}
      autoPlay
      loop
      controls={false}
      clickToPlay
      initiallyMuted
      acknowledgeRemotionLicense
      aria-label={label}
    />
  );
}
