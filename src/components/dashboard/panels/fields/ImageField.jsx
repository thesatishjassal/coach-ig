"use client";

import { Picture } from "@/components/ui/Picture";
import { LOGO, PHOTO, shrinkImage } from "@/lib/images";
import { useDashboard } from "../../DashboardProvider";

export function ImageField({ kind, label, value, onChange }) {
  const { run } = useDashboard();
  return (
    <div className="shot">
      {value && <Picture className={kind} src={value} alt="" />}
      <div>
        <label className="btn">
          {label}
          <input
            className="vh"
            type="file"
            accept="image/*"
            onChange={(event) => {
              const input = event.target;
              const file = input.files?.[0];
              if (!file) return;
              void run(async () => {
                onChange(await shrinkImage(file, kind === "logo" ? LOGO : PHOTO));
              }).finally(() => {
                /* so the same file can be chosen again */
                input.value = "";
              });
            }}
          />
        </label>
        {value && (
          <button type="button" className="text" onClick={() => onChange("")}>
            Remove
          </button>
        )}
      </div>
    </div>
  );
}
