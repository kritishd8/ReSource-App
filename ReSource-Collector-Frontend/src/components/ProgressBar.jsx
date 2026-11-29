import React from 'react';
import '../styles/components/_progress-bar.scss';

const ProgressBar = ({ progress, size = 'medium', showPercentage = true, label = '' }) => {
  return (
    <div className={`progress-bar progress-bar--${size}`}>
      {label && <span className="progress-bar__label">{label}</span>}
      <div className="progress-bar__track">
        <div 
          className="progress-bar__fill" 
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>
      {showPercentage && (
        <span className="progress-bar__percentage">
          {Math.round(Math.min(100, Math.max(0, progress)))}%
        </span>
      )}
    </div>
  );
};

export default ProgressBar;
