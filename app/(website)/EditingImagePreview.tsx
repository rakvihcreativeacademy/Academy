'use client';

import { useState } from 'react';
import { AudioLines, MonitorPlay, Palette, Scissors } from 'lucide-react';
import styles from './home-motion.module.css';

const steps = [
  { label: 'Cut', icon: Scissors, image: 'preview-cut.jpg', alt: 'A video editor cutting footage on a multitrack timeline in a dark studio', width: 1600, height: 900 },
  { label: 'Grade', icon: Palette, image: 'preview-grade.jpg', alt: 'DaVinci Resolve color wheels, node graph, and scopes on a dark studio monitor', width: 1600, height: 900 },
  { label: 'Mix', icon: AudioLines, image: 'preview-mix.jpg', alt: 'Close-up of a studio audio mixing console with faders and channel knobs', width: 1600, height: 900 },
  { label: 'Export', icon: MonitorPlay, image: 'preview-export.jpg', alt: 'Cinema camera rig, field monitor, and finished footage library on a studio desk', width: 1600, height: 900 },
];

export default function EditingImagePreview() {
  const [active, setActive] = useState(0);
  const step = steps[active];

  return (
    <div className={styles.vidFrame}>
      <div className={styles.vidInner}>
        <img key={step.image} src={`/images/banners/${step.image}?v=4`} alt={step.alt} width={step.width} height={step.height} loading="lazy" decoding="async" />
        <div className={styles.vidChips} role="group" aria-label="Video editing steps">
          {steps.map(({ label, icon: Icon }, index) => (
            <button key={label} type="button" aria-pressed={index === active} onClick={() => setActive(index)}>
              <Icon size={15} aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
