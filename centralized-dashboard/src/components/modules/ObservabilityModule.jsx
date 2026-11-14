import React, { useState } from 'react';
import {
  BarChart3,
  Radio,
  Activity,
  FileCode,
  ExternalLink,
  Laptop,
  Server,
  Network,
  Copy,
  Check
} from 'lucide-react';

export default function ObservabilityModule({
  subView = 'grafana' // grafana | prometheus | exporter | explorer
}) {
  const [activeSub, setActiveSub] = useState(subView);
  const [copiedQuery, setCopiedQuery] = useState('');

  const copyQuery = (q, id) => {
    navigator.clipboard.writeText(q);
    setCopiedQuery(id);
    setTimeout(() => setCopiedQuery(''), 2000);
  };

  const promqlQueries = [
    {
      id: 'uv_active',
      title: 'Active UltraViewer Remote Sessions',
      query: 'niteops_ultraviewer_session_active == 1',
      desc: 'Filters endpoints where UltraViewer session is actively connected.'
    },
    {
      id: 'idle_duration',
      title: 'Idle Time Exceeding 5 Minutes (300s)',
      query: 'niteops_system_idle_seconds > 300',
      desc: 'Triggers alerts when user or remote partner has been inactive over 300 seconds.'
    },
    {
      id: 'cpu_usage',
      title: 'Workstation CPU Usage Over 80%',
      query: 'niteops_cpu_usage_percent > 80',
      desc: 'Workstations under heavy computational load.'
    },
    {
      id: 'dlp_clipboard',
      title: 'DLP Clipboard Lockdown Clears Total',
      query: 'rate(niteops_dlp_clipboard_cleared_total[5m])',
      desc: 'Rate of clipboard nullifications during remote desktop sessions.'
    },
    {
      id: 'net_loss',
      title: 'NetPulse Network Packet Loss > 10%',
      query: 'niteops_netpulse_packet_loss_percent > 10',
      desc: 'Detects network degradation or packet drops across LAN gateways.'
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          background: '#14243A',
          padding: '18px 24px',
          borderRadius: '12px',
          border: '1px solid #24364D'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <BarChart3 size={20} color="#00D6D0" />
            <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#F1F5F9', margin: 0 }}>
              Observability &amp; Telemetry Intelligence
            </h1>
          </div>
          <p style={{ fontSize: '0.82rem', color: '#94A3B8', margin: 0 }}>
            Dedicated Prometheus time-series metrics exporter and Grafana executive operational dashboards.
          </p>
        </div>

        {/* Sub-navigation tabs */}
        <div style={{ display: 'flex', background: '#0B1423', borderRadius: '8px', padding: '3px', border: '1px solid #24364D' }}>
          {[
            { id: 'grafana', label: 'Grafana Hub' },
            { id: 'prometheus', label: 'Prometheus Targets' },
            { id: 'exporter', label: 'Exporter Health' },
            { id: 'explorer', label: 'PromQL Explorer' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSub(tab.id)}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
                background: activeSub === tab.id ? 'rgba(0, 214, 208, 0.15)' : 'transparent',
                color: activeSub === tab.id ? '#00D6D0' : '#64748B'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* View 1: Grafana Hub */}
      {activeSub === 'grafana' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              padding: '14px 18px',
              background: '#14243A',
              border: '1px solid #24364D',
              borderRadius: '10px',
              fontSize: '0.82rem',
              color: '#94A3B8'
            }}
          >
            Grafana runs on port <code style={{ color: '#00D6D0' }}>:3000</code> with the pre-provisioned NiteOps™ Enterprise Dashboard.
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
            {[
              {
                title: 'Grafana Main Portal',
                url: 'http://10.252.1.189:3000',
                desc: 'Main visualization UI. Browse executive dashboards and incident time-series.',
                icon: <BarChart3 size={24} color="#00D6D0" />
              },
              {
                title: 'Endpoint & Remote Session Dashboard',
                url: 'http://10.252.1.189:3000/d/partum_ultraviewer_monitor',
                desc: 'UltraViewer live partner connection, idle alerts, CPU, memory, and disk telemetry.',
                icon: <Laptop size={24} color="#10B981" />
              }
            ].map((link, idx) => (
              <div
                key={idx}
                style={{
                  background: '#14243A',
                  border: '1px solid #24364D',
                  borderRadius: '10px',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '16px'
                }}
              >
                <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                  <div>{link.icon}</div>
                  <div>
                    <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#F1F5F9', marginBottom: '4px' }}>
                      {link.title}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#94A3B8', marginBottom: '8px', lineHeight: 1.5 }}>
                      {link.desc}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#00D6D0', fontFamily: 'monospace' }}>
                      {link.url}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => window.open(link.url, '_blank', 'noopener,noreferrer')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '8px',
                    background: '#101D30',
                    border: '1px solid #24364D',
                    borderRadius: '8px',
                    color: '#00D6D0',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Open Dashboard <ExternalLink size={14} />
                </button>
              </div>
            ))}
          </div>

          <div
            style={{
              padding: '16px 20px',
              background: '#101D30',
              borderRadius: '10px',
              border: '1px solid #24364D',
              fontSize: '0.8rem',
              color: '#94A3B8'
            }}
          >
            <strong>Dashboard JSON Backup:</strong> Import <code style={{ color: '#00D6D0' }}>deploy/grafana/dashboard.json</code> into any Grafana instance to restore the complete dashboard.
          </div>
        </div>
      )}

      {/* View 2: Prometheus Targets */}
      {activeSub === 'prometheus' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
            <div style={{ background: '#14243A', border: '1px solid #24364D', borderRadius: '10px', padding: '20px' }}>
              <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#F1F5F9', marginBottom: '6px' }}>
                Prometheus Scrape Targets (:9090/targets)
              </div>
              <p style={{ fontSize: '0.8rem', color: '#94A3B8', margin: '0 0 14px 0' }}>
                View health and scrape interval for all active endpoints.
              </p>
              <button
                type="button"
                onClick={() => window.open('http://10.252.1.189:9090/targets', '_blank')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  background: '#00D6D0',
                  color: '#080F1C',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  cursor: 'pointer'
                }}
              >
                Open Prometheus Targets <ExternalLink size={14} />
              </button>
            </div>

            <div style={{ background: '#14243A', border: '1px solid #24364D', borderRadius: '10px', padding: '20px' }}>
              <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#F1F5F9', marginBottom: '6px' }}>
                Prometheus Raw Query UI (:9090)
              </div>
              <p style={{ fontSize: '0.8rem', color: '#94A3B8', margin: '0 0 14px 0' }}>
                Execute raw PromQL expressions against the time-series database.
              </p>
              <button
                type="button"
                onClick={() => window.open('http://10.252.1.189:9090', '_blank')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  background: '#101D30',
                  border: '1px solid #24364D',
                  color: '#00D6D0',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  cursor: 'pointer'
                }}
              >
                Open Query Console <ExternalLink size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View 3: Exporter Health */}
      {activeSub === 'exporter' && (
        <div style={{ background: '#14243A', border: '1px solid #24364D', borderRadius: '12px', padding: '20px' }}>
          <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#F1F5F9', marginBottom: '16px' }}>
            NiteOps™ Agent Exporter Endpoints
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
            {[
              { name: 'Core Exporter', port: ':9182/metrics', desc: 'Idle telemetry, UltraViewer detection, CPU, RAM, Disk' },
              { name: 'NetPulse Exporter', port: ':9183/metrics', desc: 'Gateway latency RTT, packet loss, socket health' },
              { name: 'DLP Guard Exporter', port: ':9185/metrics', desc: 'Clipboard lockdown count, file transfer and USB blocks' }
            ].map((exp, i) => (
              <div key={i} style={{ padding: '14px', background: '#101D30', border: '1px solid #24364D', borderRadius: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#F1F5F9' }}>{exp.name}</span>
                  <span style={{ fontSize: '0.72rem', color: '#10B981', fontWeight: 600 }}>Active</span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#00D6D0', fontFamily: 'monospace', marginBottom: '6px' }}>
                  {exp.port}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>{exp.desc}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* View 4: PromQL Explorer */}
      {activeSub === 'explorer' && (
        <div style={{ background: '#14243A', border: '1px solid #24364D', borderRadius: '12px', padding: '20px' }}>
          <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#F1F5F9', marginBottom: '16px' }}>
            Curated PromQL Telemetry Queries
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {promqlQueries.map((item) => (
              <div
                key={item.id}
                style={{
                  padding: '14px',
                  background: '#101D30',
                  border: '1px solid #24364D',
                  borderRadius: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '14px'
                }}
              >
                <div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#F1F5F9', marginBottom: '4px' }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#94A3B8', marginBottom: '6px' }}>
                    {item.desc}
                  </div>
                  <code style={{ fontSize: '0.75rem', color: '#00D6D0', fontFamily: 'monospace' }}>
                    {item.query}
                  </code>
                </div>

                <button
                  type="button"
                  onClick={() => copyQuery(item.query, item.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '6px 12px',
                    background: '#14243A',
                    border: '1px solid #24364D',
                    borderRadius: '6px',
                    color: '#F1F5F9',
                    fontSize: '0.74rem',
                    cursor: 'pointer'
                  }}
                >
                  {copiedQuery === item.id ? <Check size={13} color="#10B981" /> : <Copy size={13} />}
                  <span>{copiedQuery === item.id ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
