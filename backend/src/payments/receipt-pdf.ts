import { drawTable, pkr, renderPdf, ymd } from '../common/pdf';
import { PaymentsService } from './payments.service';

type Receipt = Awaited<ReturnType<PaymentsService['receipt']>>;

export function receiptPdf(r: Receipt): Promise<Buffer> {
  return renderPdf((doc) => {
    const plot = r.booking.plot;
    doc.fillColor('#065f46').font('Helvetica-Bold').fontSize(18).text(r.society.name);
    doc.fillColor('#475569').font('Helvetica').fontSize(9).text([r.society.address, r.society.city].filter(Boolean).join(', '));
    doc.text([r.society.phone, r.society.email].filter(Boolean).join('  |  '));
    doc.moveDown();
    doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(14).text(r.amount < 0 ? 'PAYMENT REVERSAL' : 'PAYMENT RECEIPT', { align: 'center' });
    doc.moveDown(0.5);
    doc.font('Helvetica').fontSize(10);
    const line = (k: string, v: string) => {
      const y = doc.y;
      doc.fillColor('#64748b').text(k, 48, y, { width: 140 });
      doc.fillColor('#0f172a').text(v, 190, y, { width: 360 });
      doc.moveDown(0.2);
    };
    line('Receipt No', r.receiptNo);
    line('Date', ymd(r.paidAt));
    line('Booking No', r.booking.bookingNo);
    line('Customer', `${r.booking.customer.fullName} (CNIC ${r.booking.customer.cnic})`);
    line('Plot', `${plot.block.phase.name} / Block ${plot.block.name} / Plot ${plot.plotNumber} (${plot.size} ${plot.sizeUnit.toLowerCase()})`);
    line('Payment Mode', r.mode.replace('_', ' ') + (r.reference ? ` — Ref: ${r.reference}` : ''));
    if (r.reversalOf) line('Reverses', r.reversalOf);
    if (r.reversedBy) line('Status', `REVERSED by ${r.reversedBy}`);
    if (r.notes) line('Notes', r.notes);
    doc.moveDown(0.5);
    doc.font('Helvetica-Bold').fontSize(16).fillColor('#065f46').text(`Amount: ${pkr(r.amount)}`, 48);
    doc.moveDown(0.8);
    drawTable(doc, [
      { key: 'label', header: 'Applied to' },
      { key: 'dueDate', header: 'Due date', format: 'date', width: 100 },
      { key: 'amount', header: 'Amount', format: 'money', width: 120 },
    ], r.allocations);
    doc.moveDown();
    doc.font('Helvetica').fontSize(10).fillColor('#0f172a');
    line('Net price', pkr(r.summary.netAmount));
    line('Total paid to date', pkr(r.summary.totalPaid));
    line('Remaining balance', pkr(r.summary.remaining));
    if (r.summary.nextDue) line('Next due', `${pkr(r.summary.nextDue.amount)} on ${ymd(r.summary.nextDue.dueDate)}`);
    doc.moveDown(2);
    doc.fontSize(9).fillColor('#64748b').text(`Received by: ${r.collectedBy}`, 48);
    doc.text(`Printed: ${new Date().toLocaleString('en-PK')}`);
    doc.moveDown(2);
    doc.text('______________________', 380).text('Authorised signature', 380);
  });
}
