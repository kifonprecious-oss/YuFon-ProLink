import React from 'react';
import { X, Printer, Download } from 'lucide-react';

export default function ReceiptModal({ receipt, onClose }) {
  if (!receipt) return null;

  const issuedDate = receipt.issuedAt
    ? new Date(receipt.issuedAt).toLocaleString()
    : new Date().toLocaleString();

  const amountText = `${Number(receipt.amountReleased || 0).toLocaleString()} ${receipt.currency || 'XAF'}`;
  const remainingText = `${Number(receipt.remainingEscrowBalance || 0).toLocaleString()} ${receipt.currency || 'XAF'}`;

  const handlePrint = () => {
    const receiptHtml = `
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Receipt ${receipt.receiptNumber || ''}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #0f172a; padding: 32px; max-width: 640px; margin: 0 auto; }
            h1 { font-size: 20px; margin: 0 0 4px; }
            .muted { color: #64748b; font-size: 12px; margin-bottom: 24px; }
            .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
            .label { color: #475569; }
            .value { font-weight: 700; text-align: right; }
            .notes { margin-top: 18px; padding: 12px; background: #f8fafc; border-radius: 8px; font-size: 13px; }
          </style>
        </head>
        <body>
          <h1>YuFon-ProLink Payment Receipt</h1>
          <div class="muted">Receipt #${receipt.receiptNumber || ''} • Issued ${issuedDate}</div>
          <div class="row"><span class="label">Project</span><span class="value">${receipt.projectTitle || ''}</span></div>
          <div class="row"><span class="label">Client</span><span class="value">${receipt.clientName || ''}</span></div>
          <div class="row"><span class="label">Professional</span><span class="value">${receipt.professionalName || ''}</span></div>
          <div class="row"><span class="label">Release Type</span><span class="value">${receipt.releaseType || 'Release'}</span></div>
          <div class="row"><span class="label">Amount Released</span><span class="value">${amountText}</span></div>
          <div class="row"><span class="label">Remaining Escrow</span><span class="value">${remainingText}</span></div>
          <div class="row"><span class="label">Payment Method</span><span class="value">${receipt.paymentMethod || 'Escrow'}${receipt.paymentPhone ? ` (${receipt.paymentPhone})` : ''}</span></div>
          <div class="row"><span class="label">Transaction Ref</span><span class="value">${receipt.transactionRef || ''}</span></div>
          ${receipt.notes ? `<div class="notes"><strong>Notes:</strong> ${receipt.notes}</div>` : ''}
        </body>
      </html>
    `;

    const win = window.open('', '_blank', 'width=720,height=800');
    if (!win) return;
    win.document.write(receiptHtml);
    win.document.close();
    win.focus();
    win.print();
  };

  const handleDownload = () => {
    const lines = [
      'YuFon-ProLink Payment Receipt',
      '==============================',
      `Receipt Number : ${receipt.receiptNumber || ''}`,
      `Issued At      : ${issuedDate}`,
      `Project        : ${receipt.projectTitle || ''}`,
      `Client         : ${receipt.clientName || ''}`,
      `Professional   : ${receipt.professionalName || ''}`,
      `Release Type   : ${receipt.releaseType || 'Release'}`,
      `Amount Released: ${amountText}`,
      `Remaining Esc. : ${remainingText}`,
      `Payment Method : ${receipt.paymentMethod || 'Escrow'}${receipt.paymentPhone ? ` (${receipt.paymentPhone})` : ''}`,
      `Transaction Ref: ${receipt.transactionRef || ''}`,
      receipt.notes ? `Notes          : ${receipt.notes}` : ''
    ].filter(Boolean);

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${receipt.receiptNumber || 'receipt'}.txt`;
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
          aria-label="Close receipt"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="border-b border-slate-200 pb-3">
          <h2 className="text-lg font-black">Payment Receipt</h2>
          <p className="text-xs text-slate-500">
            #{receipt.receiptNumber} • {issuedDate}
          </p>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500">Project</span>
            <span className="font-bold text-right">{receipt.projectTitle}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500">Client</span>
            <span className="font-semibold">{receipt.clientName}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500">Professional</span>
            <span className="font-semibold">{receipt.professionalName}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500">Release Type</span>
            <span className="font-semibold">{receipt.releaseType || 'Release'}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500">Amount Released</span>
            <span className="font-black text-emerald-700">{amountText}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500">Remaining Escrow</span>
            <span className="font-semibold">{remainingText}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500">Payment Method</span>
            <span className="font-semibold">
              {receipt.paymentMethod || 'Escrow'}
              {receipt.paymentPhone ? ` (${receipt.paymentPhone})` : ''}
            </span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-500">Transaction Ref</span>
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
            Print Receipt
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