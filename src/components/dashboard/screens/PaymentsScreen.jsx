"use client";

import { AccountProvider, useAccount } from "@/components/account/AccountProvider";
import { ConnectionRows } from "@/components/account/ConnectionRows";
import { useDashboard } from "../DashboardProvider";
import { PageHead, UrlForm, useSayOnce } from "../parts";

function OtherLink() {
  const { account, save } = useAccount();
  return (
    <UrlForm
      label="Or another payment link, such as SumUp"
      button="Save"
      value={account.paymentLink}
      said="Link saved"
      onSave={(url) => save({ do: "paylink", url })}
    />
  );
}

/** How clients pay the coach. */
export function PaymentsScreen({ account, message }) {
  const { tell } = useDashboard();
  useSayOnce(message);
  return (
    <AccountProvider initial={account} tell={tell}>
      <div className="home conn">
        <PageHead title="Getting paid" />
        <ConnectionRows names={["stripe", "paypal"]} />
        <OtherLink />
      </div>
    </AccountProvider>
  );
}
