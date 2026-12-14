'use client';

import { ChevronsLeft, Volume2, VolumeX } from 'lucide-react';

type Props = {
  onSkip: () => void;
  /** زر الصوت اختياري (الافتتاحية السينمائية فقط) */
  sound?: { on: boolean; toggle: () => void };
};

/** إطار معدني في منتصف أسفل الافتتاحية، وفيه زر «تخطي المقدمة» */
export default function SkipFrame({ onSkip, sound }: Props) {
  return (
    <div className="qh-skipframe">
      <div className="qh-skipframe__inner">
        {sound && (
          <>
            <button
              type="button"
              onClick={sound.toggle}
              data-sound-toggle
              aria-pressed={sound.on}
              aria-label={sound.on ? 'كتم الصوت' : 'تشغيل الصوت'}
              className="qh-skipframe__btn qh-skipframe__icon"
            >
              {sound.on ? <Volume2 size={20} aria-hidden /> : <VolumeX size={20} aria-hidden />}
            </button>
            <span aria-hidden className="qh-skipframe__sep" />
          </>
        )}
        <button type="button" onClick={onSkip} className="qh-skipframe__btn">
          تخطي المقدمة
          <ChevronsLeft size={20} aria-hidden />
        </button>
      </div>
    </div>
  );
}
