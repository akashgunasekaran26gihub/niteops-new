import React from 'react';
import WorkstationMonitoringPanel from '../WorkstationMonitoringPanel';

export default function ItInfrastructureModule({ onNavigateToDlp, onNavigateToAdmin }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <WorkstationMonitoringPanel
        onNavigateToDlp={onNavigateToDlp}
        onNavigateToAdmin={onNavigateToAdmin}
      />
    </div>
  );
}
