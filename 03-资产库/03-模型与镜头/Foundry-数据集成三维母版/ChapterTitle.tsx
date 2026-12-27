import React, {type ReactNode} from 'react';

export function ChapterTitle({label, title, opacity = 1, onModel = false}: {
  label: string; title: ReactNode; opacity?: number; onModel?: boolean;
}) {
  return <div style={{position: 'absolute', inset: '0 0 auto', height: 250, pointerEvents: 'none', opacity}}>
    {onModel && <div style={{position: 'absolute', inset: '0 auto 0 0', width: 1560,
      background: 'linear-gradient(180deg, #edf2f6f2 0%, #edf2f6e6 54%, #edf2f600 100%)',
      maskImage: 'linear-gradient(90deg, #000 64%, #0000 100%)'}} />}
    <div style={{position: 'absolute', left: 99, top: 104, right: 99}}>
      <div style={{fontSize: 24, fontWeight: 650, lineHeight: '29px', color: '#2b61ac', letterSpacing: 1.5}}>
        {label}
      </div>
      <div style={{fontSize: 66, fontWeight: 750, lineHeight: 1.19, letterSpacing: -2.4, marginTop: 13,
        color: '#172c47'}}>{title}</div>
    </div>
  </div>;
}
