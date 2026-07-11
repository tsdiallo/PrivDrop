import Link from "next/link";

export const metadata = { title: "Commandes — Back office PrivDrop" };

export default function AdminCommandesPage() {
  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-4xl tracking-wide">Commandes</h1>
      <div className="mt-8 rounded-2xl border border-dashed border-ink-700 p-10 text-center">
        <p className="font-medium">Aucune commande centralisée pour l&apos;instant</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-bone-300">
          Les commandes sont actuellement confirmées côté client (mode démo). Elles seront
          centralisées ici dès que les webhooks de paiement (Stripe / CinetPay) seront actifs —
          colle tes clés dans{" "}
          <Link href="/admin/integrations" className="text-gold-400 hover:underline">
            Intégrations API
          </Link>{" "}
          pour activer l&apos;encaissement réel.
        </p>
      </div>
    </div>
  );
}
