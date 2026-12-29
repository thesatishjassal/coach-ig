"use client";

import { PanelTop } from "../../parts/PanelTop";
import { CardsSetting } from "./CardsSetting";
import { HoursSetting } from "./HoursSetting";
import { InvoiceSetting } from "./InvoiceSetting";
import { ProfileSetting } from "./ProfileSetting";
import { TimeOffSetting } from "./TimeOffSetting";

const SETTINGS = {
  profile: ["Contact details", ProfileSetting],
  hours: ["Working hours", HoursSetting],
  off: ["Time off", TimeOffSetting],
  cards: ["Your notifications", CardsSetting],
  invoice: ["Invoices and tax", InvoiceSetting],
};

export function SettingPanel({ setting }) {
  const [title, Form] = SETTINGS[setting];
  return (
    <>
      <PanelTop title={title} />
      <Form />
    </>
  );
}
