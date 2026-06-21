/**
 * MustPayModal — shown when the engine is in PHASE.MUST_PAY because the
 * current player owes more than they have. They can:
 *   • Open property management (mortgage / sell houses)
 *   • Open trade (existing TradeModal flow)
 *   • Concede → bankruptcy + WinnerScreen
 *
 * Modal stays open until either engine.tryPayDebt() succeeds (player.money
 * reaches non-negative) or engine.concedeBankruptcy() fires.
 */

import { t } from '../i18n/index.js';

export default function MustPayModal({
  engine,
  myPlayerId,
  onOpenSellMortgage,
  onOpenTrade,
  onConcede,
  onTryPay,
}) {
  const debt = engine.debt;
  if (!debt) return null;
  const debtor   = engine.playerById(debt.playerId);
  const creditor = debt.creditorId != null ? engine.playerById(debt.creditorId) : null;
  const isMe     = debtor?.id === myPlayerId;

  // Spectator view (opponent watching) — show a passive "wait" message.
  if (!isMe) {
    return (
      <div className="modal-backdrop">
        <div className="modal must-pay-modal">
          <h2 className="modal-title">⏳ {t('mustPay.heading')}</h2>
          <p className="hint">
            {creditor
              ? t('mustPay.owesTo', { creditor: creditor.name })
              : t('mustPay.owesBank')}
          </p>
          <p className="hint small">{t('trade.pendingHint')}</p>
        </div>
      </div>
    );
  }

  const netWorth = debtor.netWorth(engine.ownedBy(debtor.id));
  const canPay   = debtor.money >= 0;

  return (
    <div className="modal-backdrop">
      <div className="modal must-pay-modal">
        <h2 className="modal-title">💸 {t('mustPay.heading')}</h2>

        <p className="hint">
          {creditor
            ? t('mustPay.owesTo', { creditor: creditor.name })
            : t('mustPay.owesBank')}
        </p>

        <div className="modal-row"><span>{t('mustPay.debtLabel')}</span>
          <strong className="debt-amount">${debt.amount}</strong></div>
        <div className="modal-row"><span>{t('mustPay.cashLabel')}</span>
          <strong>${debtor.money}</strong></div>
        <div className="modal-row"><span>{t('mustPay.netLabel')}</span>
          <strong>${netWorth}</strong></div>

        <p className="hint small">{t('mustPay.hint')}</p>

        <div className="modal-actions">
          <button onClick={onOpenSellMortgage}>{t('mustPay.sellMortgageBtn')}</button>
          <button onClick={onOpenTrade}>{t('mustPay.tradeBtn')}</button>
        </div>

        <div className="modal-actions">
          <button className="primary" disabled={!canPay} onClick={onTryPay}>
            ✅ {t('mustPay.closeBtn')}
          </button>
          <button
            className="danger"
            onClick={() => {
              if (window.confirm(t('mustPay.concedeConfirm'))) onConcede();
            }}
          >
            {t('mustPay.concedeBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
