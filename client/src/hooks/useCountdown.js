import { useEffect, useState } from 'react';

export const useCountdown = (expiryTime) => {
  const calculate = () => {
    if (!expiryTime) return { expired: true, label: 'N/A', totalMs: 0, urgent: false };
    const diff = new Date(expiryTime).getTime() - Date.now();
    if (diff <= 0) {
      return { expired: true, label: 'Expired', totalMs: 0, urgent: false };
    }
    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    let label = '';
    if (days > 0) {
      label = `${days}d ${hours}h left`;
    } else if (hours > 0) {
      label = `${hours}h ${minutes}m left`;
    } else {
      label = `${minutes}m ${seconds}s left`;
    }

    return {
      expired: false,
      label,
      totalMs: diff,
      urgent: diff < 2 * 60 * 60 * 1000, // under 2 hours
    };
  };

  const [state, setState] = useState(calculate);

  useEffect(() => {
    setState(calculate());
    const timer = setInterval(() => {
      setState(calculate());
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiryTime]);

  return state;
};
