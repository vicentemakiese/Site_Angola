'use client';

import { useEffect, useState } from 'react';
import { ItRoutingPanel } from '@/modules/kocc/components/ItRoutingPanel';
import {
  listRecentBetaFeedback,
  type KoccBetaFeedbackRow,
} from '@/modules/kocc/services/kocc-client';

/** Loads the same beta_feedback inbox the Admin hub already reads. */
export function AdminItRoutingLoader() {
  const [inbox, setInbox] = useState<KoccBetaFeedbackRow[]>([]);

  useEffect(() => {
    let cancelled = false;
    void listRecentBetaFeedback(40).then((res) => {
      if (cancelled) return;
      setInbox(res.ok ? res.data : []);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return <ItRoutingPanel inbox={inbox} />;
}
