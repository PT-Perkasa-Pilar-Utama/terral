/**
 * Beautiful, modern HTML template generator for success and error states.
 */
export function renderVoucherRedemptionHtml(data: {
  success: boolean;
  message: string;
  code?: string;
  amount?: string;
  driverName?: string | null | undefined;
  vehiclePlate?: string | null | undefined;
  destinationName?: string | null | undefined;
  timestamp?: string | null | undefined;
}): string {
  const title = data.success ? "Pencairan Berhasil" : "Pencairan Gagal";
  const iconSvg = data.success
    ? `<svg class="icon success-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
         <polyline points="20 6 9 17 4 12"></polyline>
       </svg>`
    : `<svg class="icon error-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
         <circle cx="12" cy="12" r="10"></circle>
         <line x1="12" y1="8" x2="12" y2="12"></line>
         <line x1="12" y1="16" x2="12.01" y2="16"></line>
       </svg>`;

  const cardThemeClass = data.success ? "theme-success" : "theme-error";

  let detailsHtml = "";
  if (data.success) {
    detailsHtml = `
      <div class="amount-badge">${data.amount || "Rp 0.-"}</div>
      <table class="details-table">
        <tr>
          <td class="label">Sopir</td>
          <td class="value">${data.driverName || "-"}</td>
        </tr>
        <tr>
          <td class="label">Nopol</td>
          <td class="value">${data.vehiclePlate || "-"}</td>
        </tr>
        <tr>
          <td class="label">Tujuan</td>
          <td class="value">${data.destinationName || "-"}</td>
        </tr>
        <tr>
          <td class="label">Waktu</td>
          <td class="value">${data.timestamp || "-"}</td>
        </tr>
      </table>
    `;
  } else if (data.code) {
    detailsHtml = `
      <div class="error-code-badge">${data.code}</div>
      <p class="error-desc">Silakan hubungi administrator jika Anda merasa ini adalah kesalahan atau coba scan ulang.</p>
    `;
  }

  return `<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title} - Terral</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
      :root {
        --bg-gradient-start: #0f172a;
        --bg-gradient-end: #1e293b;
        --card-bg: rgba(255, 255, 255, 0.95);
        --text-primary: #0f172a;
        --text-secondary: #475569;
        
        --success-primary: #10b981;
        --success-bg: #ecfdf5;
        --success-border: #a7f3d0;
        
        --error-primary: #ef4444;
        --error-bg: #fef2f2;
        --error-border: #fca5a5;
      }

      * {
        box-sizing: border-box;
        margin: 0;
        padding: 0;
      }

      body {
        font-family: 'Inter', ui-sans-serif, system-ui, -apple-system, sans-serif;
        background: linear-gradient(135deg, var(--bg-gradient-start), var(--bg-gradient-end));
        color: var(--text-primary);
        display: flex;
        justify-content: center;
        align-items: center;
        min-height: 100vh;
        padding: 24px;
      }

      .container {
        width: 100%;
        max-width: 440px;
        perspective: 1000px;
      }

      .card {
        background: var(--card-bg);
        border-radius: 20px;
        padding: 40px 32px;
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 10px 10px -5px rgba(0, 0, 0, 0.3);
        text-align: center;
        transition: transform 0.3s ease;
        border: 1px solid rgba(255, 255, 255, 0.2);
        backdrop-filter: blur(10px);
        transform: translateY(0);
        animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }

      @keyframes slideUp {
        from {
          opacity: 0;
          transform: translateY(40px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .icon-container {
        width: 80px;
        height: 80px;
        border-radius: 50%;
        margin: 0 auto 24px auto;
        display: flex;
        justify-content: center;
        align-items: center;
        position: relative;
      }

      .theme-success .icon-container {
        background-color: var(--success-bg);
        border: 2px solid var(--success-border);
        color: var(--success-primary);
      }

      .theme-error .icon-container {
        background-color: var(--error-bg);
        border: 2px solid var(--error-border);
        color: var(--error-primary);
      }

      .icon {
        width: 40px;
        height: 40px;
      }

      .success-icon {
        animation: scaleIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
      }

      .error-icon {
        animation: shake 0.5s ease-in-out forwards;
      }

      @keyframes scaleIn {
        0% {
          transform: scale(0);
          opacity: 0;
        }
        100% {
          transform: scale(1);
          opacity: 1;
        }
      }

      @keyframes shake {
        0%, 100% { transform: translateX(0); }
        20%, 60% { transform: translateX(-6px); }
        40%, 80% { transform: translateX(6px); }
      }

      .message-title {
        font-size: 22px;
        font-weight: 800;
        margin-bottom: 12px;
        letter-spacing: -0.02em;
      }

      .theme-success .message-title {
        color: #065f46;
      }

      .theme-error .message-title {
        color: #991b1b;
      }

      .message-text {
        font-size: 15px;
        line-height: 1.6;
        color: var(--text-secondary);
        margin-bottom: 28px;
        font-weight: 500;
      }

      .amount-badge {
        font-size: 32px;
        font-weight: 800;
        color: #047857;
        background: #f0fdf4;
        border: 1px solid #bbf7d0;
        border-radius: 12px;
        padding: 12px 24px;
        display: inline-block;
        margin-bottom: 28px;
        letter-spacing: -0.03em;
        box-shadow: 0 4px 6px -1px rgba(16, 185, 129, 0.1);
      }

      .error-code-badge {
        font-size: 14px;
        font-weight: 700;
        color: #b91c1c;
        background: #fef2f2;
        border: 1px solid #fee2e2;
        border-radius: 6px;
        padding: 6px 12px;
        display: inline-block;
        margin-bottom: 16px;
        letter-spacing: 0.05em;
      }

      .error-desc {
        font-size: 14px;
        color: #64748b;
        line-height: 1.5;
        margin-bottom: 12px;
      }

      .details-table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 16px;
        text-align: left;
        background: #f8fafc;
        border-radius: 12px;
        overflow: hidden;
        border: 1px solid #e2e8f0;
      }

      .details-table tr:not(:last-child) {
        border-bottom: 1px solid #e2e8f0;
      }

      .details-table td {
        padding: 14px 18px;
        font-size: 14px;
      }

      .details-table td.label {
        color: #64748b;
        font-weight: 600;
        width: 35%;
      }

      .details-table td.value {
        color: #0f172a;
        font-weight: 700;
      }

      .footer {
        margin-top: 32px;
        font-size: 12px;
        color: #94a3b8;
        font-weight: 500;
      }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="card ${cardThemeClass}">
        <div class="icon-container">
          ${iconSvg}
        </div>
        <h1 class="message-title">${title}</h1>
        <p class="message-text">${data.message}</p>
        
        ${detailsHtml}
        
        <div class="footer">
          &copy; ${new Date().getFullYear()} PT Bangun Djaya Sentosa. Hak Cipta Dilindungi.
        </div>
      </div>
    </div>
  </body>
</html>`;
}
