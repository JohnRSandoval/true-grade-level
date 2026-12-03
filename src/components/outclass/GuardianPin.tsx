"use client";

import { useId, useState } from "react";
import "./guardian-pin.css";

export function GuardianPin({ name = "pin", label = "Guardian PIN", setup = false, confirm = false }: {
  name?: string; label?: string; setup?: boolean; confirm?: boolean;
}) {
  const id = useId();
  const [value, setValue] = useState("");
  return <label className="oc-pin-field" htmlFor={id}>{label}
    <span className="oc-pin-entry">
      <input id={id} name={name} type="password" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} required
        aria-label={label} autoComplete={setup ? "new-password" : "off"} value={value}
        onChange={e => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
          setValue(digits);
          if (!setup) return;
          const form = e.currentTarget.form;
          const other = form?.elements.namedItem(confirm ? "pin" : "confirmPin");
          if (!(other instanceof HTMLInputElement)) return;
          const confirmation = confirm ? e.currentTarget : other;
          confirmation.setCustomValidity(digits.length === 4 && other.value.length === 4 && digits !== other.value
            ? "The PINs don’t match. Enter the same four digits." : "");
          if (!confirm && digits.length === 4) other.focus();
        }} />
      {[0, 1, 2, 3].map(i => <span key={i} aria-hidden="true" data-active={i === Math.min(value.length, 3)}>{value[i] ? "•" : ""}</span>)}
    </span>
  </label>;
}
