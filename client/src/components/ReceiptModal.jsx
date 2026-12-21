import React from 'react';
import { X, Printer, Download, CheckCircle2 } from 'lucide-react';

export default function ReceiptModal({ receipt, onClose }) {
  if (!receipt) return null;

  const issuedDate = receipt.issuedAt
    ? new Date(receipt.issuedAt).toLocaleString()
    : new Date().toLocaleString();

  const amountVal = receipt.amountPaid ?? receipt.amountReleased ?? 0;
  const amountText = `${Number(amountVal).toLocaleString()} ${receipt.currency || 'XAF'}`;

  const clientConfirmedText = receipt.clientConfirmedAt
    ? new Date(receipt.clientConfirmedAt).toLocaleString()
    : 'Confirmed';

  const proConfirmedText = receipt.proConfirmedAt
    ? new Date(receipt.proConfirmedAt).toLocaleString()
    : 'Confirmed';

  const handlePrint = () => {
    const agreementHtml = `
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Payment Agreement ${receipt.receiptNumber || ''}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #0f172a; padding: 36px; max-width: 680px; margin: 0 auto; }
            h1 { font-size: 22px; margin: 0 0 6px; }
            .subtitle { color: #047857; font-size: 13px; font-weight: bold; margin-bottom: 4px; }
            .muted { color: #64748b; font-size: 12px; margin-bottom: 24px; }
            .statement { background: #f0fdf4; border: 1px solid #bbf7d0; padding: 14px 16px; border-radius: 8px; font-size: 14px; line-height: 1.5; margin-bottom: 20px; }
            .row { display: flex; justify-content: space-between; padding: 9px 0; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
            .label { color: #475569; }
            .value { font-weight: 700; text-align: right; }
            .notes { margin-top: 18px; padding: 12px; background: #f8fafc; border-radius: 8px; font-size: 13px; }
            .footer { margin-top: 32px; font-size: 11px; color: #64748b; text-align: center; }
          </style>
        </head>
        <body>
          <div class="subtitle">YuFon-ProLink • Verified Record</div>
          <h1>Payment Confirmation Agreement</h1>
          <div class="muted">Agreement #${receipt.receiptNumber || ''} • Issued ${issuedDate}</div>

          <div class="statement">
            This document confirms that both <strong>${receipt.clientName || 'Client'}</strong> (Client) and
            <strong>${receipt.professionalName || 'Professional'}</strong> (Professional) have mutually agreed and confirmed
            that a payment of <strong>${amountText}</strong> has been completed outside the platform for the project
            <strong>"${receipt.projectTitle || ''}"</strong>.
          </div>

          <div class="row"><span class="label">Project Title</span><span class="value">${receipt.projectTitle || ''}</span></div>
          <div class="row"><span class="label">Client</span><span class="value">${receipt.clientName || ''}</span></div>
          <div class="row"><span class="label">Professional</span><span class="value">${receipt.professionalName || ''}</span></div>
          <div class="row"><span class="label">Confirmed Amount Paid</span><span class="value">${amountText}</span></div>
          <div class="row"><span class="label">Client Confirmed</span><span class="value">${clientConfirmedText}</span></div>
          <div class="row"><span class="label">Professional Confirmed</span><span class="value">${proConfirmedText}</span></div>
          <div class="row"><span class="label">Agreement Reference</span><span class="value">${receipt.transactionRef || ''}</span></div>
          ${receipt.notes ? `<div class="notes"><strong>Notes:</strong> ${receipt.notes}</div>` : ''}
          <div class="footer">Saved permanently for both parties on YuFon-ProLink.</div>
        </body>
      </html>
    `;

    const win = window.open('', '_blank', 'width=760,height=840');
    if (!win) return;
    win.document.write(agreementHtml);
    win.document.close();
    win.focus();
    win.print();
  };

  const handleDownload = () => {
    const lines = [
      'YuFon-ProLink Payment Confirmation Agreement',
      '============================================',
      `Agreement Number       : ${receipt.receiptNumber || ''}`,
      `Issued At              : ${issuedDate}`,
      `Project Title          : ${receipt.projectTitle || ''}`,
      `Client                 : ${receipt.clientName || ''}`,
      `Professional           : ${receipt.professionalName || ''}`,
      `Confirmed Amount Paid  : ${amountText}`,
      `Client Confirmed At    : ${clientConfirmedText}`,
      `Professional Conf. At  : ${proConfirmedText}`,
      `Agreement Reference    : ${receipt.transactionRef || ''}`,
      receipt.notes ? `Notes                  : ${receipt.notes}` : '',
      '',
      'Both parties confirm that payment for this project was completed outside the platform.'
    ].filter((line, idx, arr) => line !== '' || arr[idx - 1] !== '');

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${receipt.receiptNumber || 'payment-agreement'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-white text-slate-900 rounded-3xl max-w-lg w-full p-6 relative space-y-4 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-500 hover:text-slate-900 p-1.5"
          aria-label="Close agreement"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="border-b border-slate-200 pb-3">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 mb-1">
            <CheckCircle2 className="h-3.5 w-3.5" /> Confirmed by Both Parties
          </div>
          <h2 className="text-lg font-black">Payment Confirmation Agreement</h2>
          <p className="text-xs text-slate-500">
            #{receipt.receiptNumber} • {issuedDate}
          </p>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 text-xs text-emerald-950 leading-relaxed">
          Both <strong>{receipt.clientName}</strong> (Client) and{' '}
          <strong>{receipt.professionalName}</strong> (Professional) confirm that{' '}
          <strong>{amountText}</strong> was paid outside the platform for{' '}
          <strong>“{receipt.projectTitle}”</strong>.
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500">Confirmed Amount Paid</span>
            <span className="font-black text-emerald-700">{amountText}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500">Client Confirmed</span>
            <span className="font-semibold text-right">{clientConfirmedText}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500">Professional Confirmed</span>
            <span className="font-semibold text-right">{proConfirmedText}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-500">Agreement Reference</span>
            <span className="font-mono text-[11px]">{receipt.transactionRef}</span>
          </div>
          {receipt.notes && (
            <div className="bg-slate-50 rounded-xl p-3 text-slate-700">
              <strong className="text-slate-900">Notes:</strong> {receipt.notes}
            </div>
          )}
        </div>

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl text-xs"
          >
            <Printer className="h-4 w-4" />
            Print Agreement
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl text-xs"
          >
            <Download className="h-4 w-4" />
            Download .txt
          </button>
        </div>
      </div>
    </div>
  );
}