/**
 * NitechSpark Cryptographic License Service
 * Uses Web Crypto API to sign licenses with RSA-PSS SHA-256
 */

export const DEFAULT_VENDOR_PRIVATE_KEY_PEM = `-----BEGIN PRIVATE KEY-----
MIIJQwIBADANBgkqhkiG9w0BAQEFAASCCS0wggkpAgEAAoICAQC1RkSYYVNOE8kb
pblLHBGoVHm2yMhuej7bIDBhDVc2PPIHp0u4bAxDbauYhcrK6b3n2KvWq7w3aZIU
EodNp1y6ddXZeHjkh3ghaFeRXWaAmAoKs3nWLRRTxe3sG8dqobJsAoNpp8J0hHph
ANpNZgrR+l9q7ERJvrtIARRFVtXJI7d2GNCmsbFYpG/pklQ/ZvM2Mi8tQOz+/leC
uTdJA5+QCpHoWg5FpNPyEkSZQwNwYp2Jm4KHaMV1HAHBv4u+nAO0O45/me32+tuP
kBwTmbMoNLfZRG9W5KNqty9SZFfO6rVqUbQjYRT940LtZrKb/EVCQHbKLHGAkeLH
E88dH60bJ0QACeAxBOEzrdU2UAu+iPZ+x4gMDRr2Dt76hrbiT0QQk/w5a52anaXk
8b/g7oeia4/K/h/SPBeGjWvcakSGXjhR5mNAznObvfNiAOifn/R0szFWvUKdMCku
nBaI9GVwJ1hXnm0fPjqqQ0Xk1buIu+qNmqcWxJdkCaUt2zOmCN2pLiVt8bPZpnTP
IAAPlYpTLGINn2Hb6vBGFwtbknMjzRElqMhw2e03ws+I4oSNUI/B+j5KGn+AO8cz
hGgmmzWbp8QrhdtdaLu8Wp20j1F3QIjS/I0PKpYa6gOXBIgmrnIy97GhV9DOibAf
Bl9o8goHLoRmuKGs0sRclAfsK6Kf3wIDAQABAoICACl2qbELLgFhcDJFPXVrNbTB
odeH5KS0jJUVr0s7wHOVDC1o/F5yRHnV55arH8A7J+eUvXWMcbBhEvtJY66E9iZm
VqR4NHrda8KEeeczrIMEg+N/uwIc7JXe47WKgxomY0fmaUWtDEMXnGB8z/I9QYNX
GCU+Zr5RhMgLCyZzHtJzu36lXXCLm4uxjTGpeWDJPR9r6jOZMrx+0+iAUh9+1ywc
5tP1aWdPtPUdbZh65hn6TJuRuREdC3FmlxZIqH/Qct5ycv1H6dEA/2C+r1ViZkLv
kA//4dHH2YNK5GWdsyIOuLFZf/FJvwH1zjS8NWWNlg/569IByXKFrBAqPUklmjQE
jBq+OdU/ia0oIt5FONihBzZrgSU4LILThJz+8sdWmmDVtYU5cJfiMFXYHRKEGZMY
niZE0b5hAKaA73npBJZ3B4NIClBcaqD+AS8Oc4wFx8R+3lSWo/HXf5gb+OBL96KD
UcrgvDalhir0xoyOvCIKQozJ+Z8Sxewl02UBQAkt4U0aiPvd8b9bAv4dDbsnjCPX
HTRV3jtvQ/Ew3u+Z8qBxRxAkaQDcNw9CggToLn/LLCkiQccVW7Z2SR9C4kr7kl/Y
6vBuTBkd//nMPXEO+eayRQe9XAjT8VJcPlWeiU37kmTwsr7VbPnvRYBu2TfPu153
9Um6eeI8uOBRN1Sd1+blAoIBAQD78J5dnFc6oehlKYuRNaoyO5xK9QhP0VjARrqM
bTVCnURiIu7lg/2rOX1UYXXlz4DlCS3hUkL4DB8gkTAd6AKGRqaZrUuBSIeH0Vl/
PFp+3lM6ZOU8pEX3VfKIsEdzuSLH7k6RJ46B5Dbv9V/mK3zywpJVy0pfxSZqow9i
0ZMYvzJE8J3Zn7ZGs+P7LkmCSTWpyUqbl6Zh6StqCRkIuFUdGtjbswc7obpZBWI4
cXPhKXvOyrwIMKPHAtl4ZlR09Wc+wHeVOnl3NNJGtVJUDwfNoc6DvauYsOy3pm72
M0uDejTw4NWFvTsHegiaqHmu7Xo0kW4VhakjRHiSfhPQAjO1AoIBAQC4Mh5BAAT4
/4X/3DynZ2lPWMIljgqOcKmCJOZaoC+DzlVEAS9sK8cqjavOVNXeK06DSROy9w31
nZ8Nu6MpdH35tOKUHC+KTktV1ZOIMdvtJhxNuT+/Zz/CLABn6oiQkJgn4a1EuIQT
xN+zOukbgiG5PzkfiYs8i0j9kMmGPaPvjkeTMa5KWCK2Tgtx8amRcYGY0FMAmpD6
CBQPvXjn+fhmlq8+pXttKhHXTYMx/MMusZbPnmWEyln7827+CWwy/AhlhGjwreEZ
MBiM6inIhD+/nn9ugfk4Y7yLg3jebAEbipOfsKfi/IYkKqr0aKGydCEO4+fcz/TI
nC3HdsW/wGnDAoIBAQClgYu3uVYAeY5+ro02RofZWhmxkEj2jnN8VLqGN9PuP/xF
b+d6tXv2eNzhiuj1oJxvWdlfFThTVTs5nMd8TgciiNU3TYW1l50ZVykxEcftYkZQ
rSl+7ffcpQSgURWPa0bzCpVofBD9OZvxhUOLpHP/0lxpqhPg2FYFZbtc0oqMjkYK
zfsUlPwcdF7Hir/VrBxpvoeZsUUnOxM/JFziwp1/cjyWD4Un4nXVt1iv9bAHccYY
skxWIQXmXfPZSXggIXrC2ZN1YCWdbwDYXJOKDxm0N6DAIODSfR/1AYwRht8Lr0OK
HlmG8yoNHlj6qMTPasiGMiecUeMr/PYsXlDLrDalAoIBAQClEp1UaV0LfYwsYcal
zCJvrr7Hg0VopAT1knYyr64FdKurd1h1m8IxG6fmENdd9Pe25o3V7FzBStIZL5io
9TJUz8vjKmNckpAnS3GdM/nBzU6+RQ+hTDmynVZ7yo8656rEyxZKKQaM5PoJmPkB
4xyv9L4PymdTCgyO2ewQ9zrs3Fi+zF5DWDs7oDPXmNj7dHrNZZ2NQ/g7a3P3Kzmo
w7fe0JobDZjQm0xD5L531Oti9FqQlIase+Aq0N4eonkqM/6eZAzb7Sh3N0g5OT3a
6tJquvO/KJId/Bwj994hjy9q7EUibuH2pZLd5LMyuHZ5BGQAATVxCZl5E6ZfRM0x
7JGbAoIBAG8JHoQw3vJqvrvQ1QXQfpWy0QorSRYF+73BLdFXej3pb7s/Gx/+Up+j
eIGR60uqBl0xMWbbiKqqZk1lPtP1DMKjuNm2A/OLDOM51P1bqdJUabwChp1OqGWx
BnlQnjkGlnTBS0X7C/3H+iLVBfWxKfz/bHMiKR5hpBWU/LE7IeHuvQUKXjJkDTUN
2Kh8lv4Rg1bCdhmA6ijuRJrg3kAzBn2R2wTWUX00nhiWwuYUq49fLd0RZN6gbHtp
Fon8gcDVjolkfg0jzVsAjKBYlJ/MNAwDegIwT7DQRMCV7R0ynVdG0OJmmj7zs+Hz
hioR0Q1n2hfysczw4/I0MuH7SKE+zsg=
-----END PRIVATE KEY-----`;

function pemToBinaryDer(pem) {
  const b64 = pem.replace(/-----[^\n]+-----/g, '').replace(/\s+/g, '');
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function canonicalJsonString(obj) {
  // Recursively sort keys for deterministic canonical JSON representation
  const sorted = {};
  Object.keys(obj).sort().forEach(k => {
    sorted[k] = obj[k];
  });
  return JSON.stringify(sorted);
}

export async function signLicense(licenseData, privateKeyPem = DEFAULT_VENDOR_PRIVATE_KEY_PEM) {
  const binaryDer = pemToBinaryDer(privateKeyPem);
  
  const cryptoKey = await window.crypto.subtle.importKey(
    'pkcs8',
    binaryDer,
    {
      name: 'RSA-PSS',
      hash: 'SHA-256'
    },
    false,
    ['sign']
  );

  const canonicalString = canonicalJsonString(licenseData);
  const encoder = new TextEncoder();
  const dataBytes = encoder.encode(canonicalString);

  // Sign with RSA-PSS SHA-256 (saltLength = 32 matching SHA-256 digest size)
  const signatureBuffer = await window.crypto.subtle.sign(
    {
      name: 'RSA-PSS',
      saltLength: 32
    },
    cryptoKey,
    dataBytes
  );

  // Convert to Base64
  const signatureArray = Array.from(new Uint8Array(signatureBuffer));
  const base64Signature = btoa(String.fromCharCode.apply(null, signatureArray));

  return {
    _notice: "DO NOT MODIFY THIS FILE. Any modification invalidates cryptographic signature.",
    license_data: licenseData,
    signature_base64: base64Signature
  };
}

export function downloadLicenseFile(licenseObject, filename = "license.lic") {
  const jsonContent = JSON.stringify(licenseObject, null, 2);
  const blob = new Blob([jsonContent], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * 1-Click Pre-Licensed Client Bundle Generator
 * Loads the base SentriGrid-Agent-Installer.zip, injects the client's cryptographically
 * signed RSA-4096 license.lic directly into the zip package, and triggers an immediate download.
 */
export async function downloadPreLicensedClientBundle(client, showToast = null) {
  if (showToast) showToast(`Preparing pre-licensed installer for ${client.name}...`);
  
  if (!window.JSZip) {
    throw new Error('JSZip library is loading. Please wait a moment and try again.');
  }

  // 1. Fetch base installer zip
  const zipRes = await fetch('/SentriGrid-Agent-Installer.zip');
  if (!zipRes.ok) {
    throw new Error(`Failed to load base installer package: HTTP ${zipRes.status}`);
  }
  const zipArrayBuffer = await zipRes.arrayBuffer();

  // 2. Generate signed license payload for this client
  const modules = client.enabledModules || ['sparklock_core'];
  const features = [
    'endpoint_idle_monitoring',
    'ultraviewer_session_tracking',
    'hardware_telemetry',
    'prometheus_http_service_discovery'
  ];
  if (modules.includes('sparklock_dlp_guard')) {
    features.push(
      'remote_clipboard_lockdown',
      'corporate_wallpaper_policy',
      'usb_peripheral_restriction',
      'screen_capture_protection'
    );
  }
  if (modules.includes('sparklock_netpulse')) {
    features.push(
      'icmp_tcp_ping_latency',
      'packet_loss_jitter_tracking',
      'interface_throughput_telemetry'
    );
  }

  const start = client.startDate || new Date().toISOString().split('T')[0];
  const end = client.endDate || new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().split('T')[0];
  const d1 = new Date(start);
  const d2 = new Date(end);
  const validDays = Math.max(1, Math.ceil((d2 - d1) / (1000 * 60 * 60 * 24)));

  const payload = {
    product: 'SentriGrid™ Enterprise',
    vendor: 'NSK Groups — NitechSpark Division',
    license_tier: 'enterprise',
    client_name: client.name,
    client_id: client.id,
    issued_at_utc: `${start}T00:00:00Z`,
    expires_at_utc: `${end}T23:59:59Z`,
    valid_days: validDays,
    max_endpoints: Number(client.maxWorkstations || 50),
    modules,
    features
  };

  const signedLicenseObj = await signLicense(payload);
  const licenseJson = JSON.stringify(signedLicenseObj, null, 2);

  // 3. Load base installer into JSZip and inject custom license
  const zip = new window.JSZip();
  await zip.loadAsync(zipArrayBuffer);
  zip.file('license.lic', licenseJson);
  zip.file('agent/license.lic', licenseJson);

  // Customize DiscoveryJobName in appsettings.json for this tenant
  try {
    const existingConfig = zip.file('appsettings.json');
    if (existingConfig) {
      const configText = await existingConfig.async('string');
      const configObj = JSON.parse(configText);
      if (configObj.MonitoringAgent) {
        configObj.MonitoringAgent.DiscoveryJobName = `${client.id.toLowerCase().replace(/[^a-z0-9_-]/g, '_')}_agent`;
      }
      const updatedConfigJson = JSON.stringify(configObj, null, 2);
      zip.file('appsettings.json', updatedConfigJson);
      zip.file('agent/appsettings.json', updatedConfigJson);
    }
  } catch (e) {
    console.warn('Could not customize appsettings.json in bundle:', e);
  }

  // 4. Generate custom zip blob
  const customBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 }
  });

  // 5. Trigger download
  const downloadUrl = URL.createObjectURL(customBlob);
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = `SentriGrid-Agent-Installer-${client.id}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(downloadUrl);

  if (showToast) showToast(`Downloaded pre-licensed bundle for ${client.name}!`);
}
