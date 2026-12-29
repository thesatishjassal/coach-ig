"use client";

import { createContext, useContext, useState } from "react";
import { callApi } from "@/lib/api";

const AccountContext = createContext(null);

export function useAccount() {
  const value = useContext(AccountContext);
  if (!value) throw new Error("useAccount needs an AccountProvider around it");
  return value;
}

export const errorText = (error) => (error instanceof Error ? error.message : String(error));

/** The coach's account and connections, for setup and for the dashboard's Connections screen. */
export function AccountProvider({ initial, tell, children }) {
  const [account, setAccount] = useState(initial);
  const api = `/${initial.slug}/api`;

  async function save(payload) {
    setAccount(await callApi(`${api}/me`, payload));
  }
  async function link(action, payload) {
    await callApi(`${api}/${action}`, payload);
    setAccount(await callApi(`${api}/me`));
  }

  return (
    <AccountContext.Provider
      value={{
        account,
        save,
        connect: (name, fields) => link("connect", { name, fields }),
        disconnect: (name) => link("disconnect", { name }),
        tell,
      }}
    >
      {children}
    </AccountContext.Provider>
  );
}
