import React, { useEffect, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';

/**
 * FinTrackLoader — Unified FinTrack-themed loading indicator
 * Variants:
 *  - 'page'    : Centered card loader for initial page loads (with automatic Render/DB cold-start messaging)
 *  - 'section' : Centered loader inside a card / table / chart area
 *  - 'inline'  : Compact inline spinner replacing numeric ฿0 values (zero layout shift)
 */
const FinTrackLoader = ({
  variant = 'section',
  size,
  message,
  subMessage,
  showColdStartHint = true,
  color,
  className = '',
  style = {}
}) => {
  const { language } = useLanguage();
  const isThai = language === 'th';
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!showColdStartHint || variant === 'inline') return;
    setElapsedSec(0);
    const interval = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [showColdStartHint, variant]);

  // Inline spinner (for stat cards, forecast values, Today summary)
  if (variant === 'inline') {
    const dim = size || 20;
    return (
      <span
        className={`ft-inline-loader ${className}`}
        role="status"
        aria-label={isThai ? 'กำลังโหลด' : 'Loading'}
        style={{
          width: `${dim}px`,
          height: `${dim}px`,
          ...(color ? { '--ft-spinner-color': color } : {}),
          ...style
        }}
      />
    );
  }

  // Dynamic messages for cold-start awareness (Render / Neon / Supabase wake-up)
  const resolvedTitle =
    message ||
    (elapsedSec >= 15
      ? isThai
        ? 'เซิร์ฟเวอร์กำลังเริ่มทำงาน...'
        : 'Server is starting up...'
      : elapsedSec >= 4
      ? isThai
        ? 'กำลังปลุกเซิร์ฟเวอร์...'
        : 'Waking up server...'
      : isThai
      ? 'กำลังโหลดข้อมูล...'
      : 'Loading data...');

  const resolvedSub =
    subMessage !== undefined
      ? subMessage
      : elapsedSec >= 15
      ? isThai
        ? 'การเชื่อมต่อครั้งแรกอาจใช้เวลา 20–40 วินาที กรุณารอสักครู่'
        : 'Initial cold start may take 20–40 seconds. Thank you for waiting.'
      : elapsedSec >= 4
      ? isThai
        ? 'กำลังเชื่อมต่อ Render และฐานข้อมูล กรุณารอสักครู่'
        : 'Connecting to backend & database, please hold on...'
      : isThai
      ? 'กำลังซิงก์ข้อมูลการเงินของคุณ'
      : 'Syncing your financial records';

  const ringSize = size || (variant === 'page' ? 56 : 40);

  if (variant === 'page') {
    return (
      <div className={`ft-loader-page ${className}`} role="status" aria-live="polite" style={style}>
        <div className="ft-loader-card">
          <div className="ft-dual-ring" style={{ width: `${ringSize}px`, height: `${ringSize}px` }}>
            <div className="ft-dual-ring-outer" />
            <div className="ft-dual-ring-inner" />
          </div>
          <div className="ft-loader-text">
            <div className="ft-loader-title">{resolvedTitle}</div>
            {resolvedSub && <div className="ft-loader-subtitle">{resolvedSub}</div>}
          </div>
          {showColdStartHint && elapsedSec >= 4 && (
            <div className="ft-loader-pill">
              <span>
                {isThai ? `รอการตอบกลับ ${elapsedSec} วินาที` : `Waiting ${elapsedSec}s`}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Default: 'section' variant (inside cards, tables, charts)
  return (
    <div className={`ft-loader-section ${className}`} role="status" aria-live="polite" style={style}>
      <div className="ft-dual-ring" style={{ width: `${ringSize}px`, height: `${ringSize}px` }}>
        <div className="ft-dual-ring-outer" />
        <div className="ft-dual-ring-inner" />
      </div>
      <div className="ft-loader-text">
        <div className="ft-loader-title">{resolvedTitle}</div>
        {resolvedSub && <div className="ft-loader-subtitle">{resolvedSub}</div>}
      </div>
    </div>
  );
};

export default FinTrackLoader;
