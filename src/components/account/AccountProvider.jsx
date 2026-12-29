"use client";

import { createContext, useContext } from "react";
import { api, useApi } from "@/api";
import { messageOf } from "@/lib/domain/errors";

const AccountContext = createContext(null);

export function useAccount() {
  const value = useContext(AccountContext);
  if (!value) throw new Error("useAccount needs an AccountProvider around it");
  return value;
}

/** The coach's account and connections, for setup and for the dashboard's connection screens. */
export function AccountProvider({ initial, tell, children }) {
  const { slug } = initial;
  const { data: account, change } = useApi(() => api.account.load(slug), [slug], { initial });

  /** Changes one connection, then shows them all as they are now. */
  const relink = (work) =>
    change(async () => {
      await work();
      return api.account.load(slug);
    });

  return (
    <AccountContext.Provider
      value={{
        account,
        tell,
        save: (details) => change(() => api.account.save(slug, details)),
        connect: (name, fields) => relink(() => api.account.connect(slug, name, fields)),
        /* says so itself when it fails, so the button doesn't have to */
        disconnect: (name) =>
          relink(() => api.account.disconnect(slug, name)).catch((error) => tell(messageOf(error))),
      }}
    >
      {children}
    </AccountContext.Provider>
  );
}
