import React from 'react';

interface Css3DFallbackProps {
  primary?: string;
  secondary?: string;
  label?: string;
  compact?: boolean;
}

export const Css3DFallback: React.FC<Css3DFallbackProps> = ({
  primary = '#6366f1',
  secondary = '#06b6d4',
  label = '3D Spatial View',
  compact = false,
}) => {
  const style = {
    '--prism-primary': primary,
    '--prism-secondary': secondary,
  } as React.CSSProperties;

  return (
    <div className={`css3d-fallback ${compact ? 'is-compact' : ''}`} style={style} aria-label={label}>
      <div className="css3d-stage">
        <div className="css3d-orbit css3d-orbit--a" />
        <div className="css3d-orbit css3d-orbit--b" />
        <div className="css3d-cube">
          <span className="css3d-face css3d-face--front" />
          <span className="css3d-face css3d-face--back" />
          <span className="css3d-face css3d-face--right" />
          <span className="css3d-face css3d-face--left" />
          <span className="css3d-face css3d-face--top" />
          <span className="css3d-face css3d-face--bottom" />
        </div>
        <div className="css3d-pedestal" />
      </div>
      {!compact && <span className="css3d-label">{label}</span>}
    </div>
  );
};
