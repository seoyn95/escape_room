// 학생 입장 QR 코드 (F-23). 외부 서비스 없이 이 기기에서 바로 그린다.
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import styles from './Teacher.module.css';

export function joinUrl(sessionId: string): string {
  return `${window.location.origin}/join/${sessionId}`;
}

export function JoinQr({ sessionId, size = 320 }: { sessionId: string; size?: number }) {
  const [image, setImage] = useState<string | null>(null);
  const url = joinUrl(sessionId);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(url, { width: size, margin: 2, errorCorrectionLevel: 'M' })
      .then((data) => {
        if (!cancelled) setImage(data);
      })
      .catch(() => setImage(null));
    return () => {
      cancelled = true;
    };
  }, [url, size]);

  return (
    <div className={styles.qr}>
      {image ? <img src={image} width={size} height={size} alt="학생 입장 QR 코드" /> : <p>QR을 만드는 중...</p>}
      <a className={styles.url} href={url}>{url}</a>
    </div>
  );
}
