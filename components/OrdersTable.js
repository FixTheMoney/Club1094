"use client";

import { formatValue } from "@/lib/format";
import { usePrefs } from "./Prefs";

const statusStyle = {
  Paid: "bg-good/15 text-good",
  Pending: "bg-warn/15 text-warn",
  Refunded: "bg-bad/15 text-bad",
};

export default function OrdersTable({ orders }) {
  const { t } = usePrefs();
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-muted">
            <th className="pb-3 font-normal">{t("Order")}</th>
            <th className="pb-3 font-normal">{t("Customer")}</th>
            <th className="pb-3 text-right font-normal">{t("Amount")}</th>
            <th className="pb-3 text-right font-normal">{t("Status")}</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className="border-t border-line">
              <td className="py-3 font-mono text-muted">{o.id}</td>
              <td className="py-3">{o.customer}</td>
              <td className="py-3 text-right tabular-nums">{formatValue(o.amount, "currency")}</td>
              <td className="py-3 text-right">
                <span className={`rounded-full px-2 py-0.5 text-xs ${statusStyle[o.status] || "text-muted"}`}>
                  {t(o.status)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
