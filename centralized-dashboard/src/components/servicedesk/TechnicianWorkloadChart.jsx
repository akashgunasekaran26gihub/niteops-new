import React from 'react';
import { UserCheck, Users, AlertCircle, Award } from 'lucide-react';

export default function TechnicianWorkloadChart({
  data,
  isLoading = false,
  error = null
}) {
  if (isLoading) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#64748B', fontSize: '0.84rem' }}>Aggregating technician workload analytics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#EF4444', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertCircle size={16} />
          <span>Technician workload unavailable: {error.message || 'Service offline'}</span>
        </div>
      </div>
    );
  }

  const workload = data?.workload || [];
  const totalTechnicians = data?.totalTechnicians ?? workload.length;
  const avgTickets = data?.averageTicketsPerTechnician ?? 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Top Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>ACTIVE ROSTERED TECHNICIANS</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#00D6D0', margin: '4px 0' }}>
            {totalTechnicians}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Authorized support engineers</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>AVG ACTIVE TICKETS / TECH</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#F1F5F9', margin: '4px 0' }}>
            {typeof avgTickets === 'number' ? avgTickets.toFixed(1) : avgTickets}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Current operational load</div>
        </div>
      </div>

      {/* Technician Workload Table & Capacity Bars */}
      <div style={cardStyle}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={18} color="#00D6D0" />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
              Technician Capacity &amp; Workload Distribution
            </h3>
          </div>
          <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
            Authorized operational queue, active assignments, closed volume, and SLA attainment.
          </p>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #24364D', color: '#64748B' }}>
                <th style={{ padding: '8px 10px' }}>TECHNICIAN</th>
                <th style={{ padding: '8px 10px' }}>DEPARTMENT</th>
                <th style={{ padding: '8px 10px' }}>ACTIVE ASSIGNED</th>
                <th style={{ padding: '8px 10px' }}>CLOSED (PERIOD)</th>
                <th style={{ padding: '8px 10px' }}>SLA MET RATE</th>
                <th style={{ padding: '8px 10px' }}>AVG RESOLUTION</th>
                <th style={{ padding: '8px 10px' }}>UTILIZATION</th>
              </tr>
            </thead>
            <tbody>
              {workload.map((tech) => {
                const util = tech.capacityUtilizationPercent ?? 50;
                const utilColor = util > 100 ? '#EF4444' : util > 85 ? '#F59E0B' : '#10B981';

                return (
                  <tr key={tech.technicianId} style={{ borderBottom: '1px solid rgba(36, 54, 77, 0.4)' }}>
                    <td style={{ padding: '10px 10px', color: '#F1F5F9', fontWeight: 600 }}>
                      {tech.technicianName}
                    </td>
                    <td style={{ padding: '10px 10px', color: '#94A3B8' }}>
                      {tech.department}
                    </td>
                    <td style={{ padding: '10px 10px', color: '#00D6D0', fontWeight: 700 }}>
                      {tech.activeAssigned}
                    </td>
                    <td style={{ padding: '10px 10px', color: '#10B981' }}>
                      {tech.closedPeriod}
                    </td>
                    <td style={{ padding: '10px 10px', color: tech.slaMetRate >= 95 ? '#10B981' : '#F59E0B', fontWeight: 600 }}>
                      {tech.slaMetRate}%
                    </td>
                    <td style={{ padding: '10px 10px', color: '#94A3B8' }}>
                      {tech.avgResolutionHours}h
                    </td>
                    <td style={{ padding: '10px 10px', minWidth: '120px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ flex: 1, height: '6px', background: '#0B1423', borderRadius: '3px', overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${Math.min(util, 100)}%`,
                              height: '100%',
                              background: utilColor,
                              borderRadius: '3px'
                            }}
                          />
                        </div>
                        <span style={{ fontSize: '0.72rem', color: utilColor, fontWeight: 700, width: '36px' }}>
                          {util}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const cardStyle = {
  background: '#14243A',
  border: '1px solid #24364D',
  borderRadius: '10px',
  padding: '20px',
  display: 'flex',
  flexDirection: 'column',
  gap: '16px'
};

const statBoxStyle = {
  background: '#14243A',
  border: '1px solid #24364D',
  borderRadius: '10px',
  padding: '16px',
  display: 'flex',
  flexDirection: 'column'
};
