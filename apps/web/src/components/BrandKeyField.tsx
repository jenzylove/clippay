"use client";

import { useEffect, useState } from "react";
import { BRAND_KEY_STORAGE } from "@/lib/api";

/** Brand only actions sign mainnet transactions, so they need the brand's key. It stays in this browser. */
export function BrandKeyField() {
  const [value, setValue] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const existing = window.localStorage.getItem(BRAND_KEY_STORAGE);
    if (existing) {
      setValue(existing);
      setSaved(true);
    }
  }, []);

  return (
    <div className="mb-8 rounded-xl border border-[#DFE2F7] bg-[#F4F5FF] px-4 py-3.5">
      <label className="text-[13px] font-semibold text-[#0D0F2E]">Brand key</label>
      <p className="mt-0.5 text-[12.5px] text-[#4A4F78]">
        Launching, pausing and testing a campaign is for the brand that funds it. Enter your brand key to unlock these buttons.
      </p>
      <div className="mt-2 flex gap-2">
        <input
          type="password"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setSaved(false);
          }}
          placeholder="Brand key"
          className="flex-1 rounded-lg border border-[#C9CDF0] bg-white px-3 py-2 font-mono text-[13px] outline-none focus:border-[#0D0F2E]"
        />
        <button
          type="button"
          onClick={() => {
            window.localStorage.setItem(BRAND_KEY_STORAGE, value.trim());
            setSaved(true);
          }}
          className="rounded-lg bg-[#1C34FF] px-4 py-2 text-[13px] font-semibold text-white"
        >
          {saved ? "Saved" : "Save"}
        </button>
      </div>
    </div>
  );
}
