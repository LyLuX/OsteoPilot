import { formatMoney, paymentMethods } from './money.js';

export default function PaymentConfirmationDetails({ payment }) {
  return (
    <>
      {formatMoney(payment.amountCents)} ·{' '}
      {paymentMethods.find((method) => method.code === payment.method)?.label} ·{' '}
      {payment.date.split('-').reverse().join('/')}
      {payment.patient && (
        <>
          {' '}
          · {payment.patient.lastName} {payment.patient.firstName}
        </>
      )}
    </>
  );
}
