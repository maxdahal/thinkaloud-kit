/* Thinkaloud Kit controls on the shared Apple HIG design system.
   Native elements, styled by src/design/base.css + styles.css. One place for every
   button, field, chip, menu and dialog so the look stays consistent. */
import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { I } from "./icons";

type Common = { className?: string; title?: string; id?: string; style?: CSSProperties; "aria-label"?: string; "aria-expanded"?: boolean; "aria-haspopup"?: "menu" | "dialog" | boolean };
const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(" ");

/* ---------- buttons ---------- */
export type ButtonVariant = "filled" | "tonal" | "outlined" | "text" | "danger";
const BTN: Record<ButtonVariant, string> = { filled: "btn primary", tonal: "btn tonal", outlined: "btn", text: "btn text", danger: "btn danger" };

export function Button({ variant = "filled", icon, trailingIcon, children, onClick, disabled, type = "button", className, ...rest }: Common & {
  variant?: ButtonVariant; icon?: string; trailingIcon?: string; children: ReactNode; onClick?: (e: React.MouseEvent) => void; disabled?: boolean; type?: "button" | "submit";
}) {
  return (
    <button {...rest} type={type} className={cx(BTN[variant], className)} disabled={disabled} onClick={onClick}>
      {icon && <I n={icon} size={16} />}
      {children}
      {trailingIcon && <I n={trailingIcon} size={16} />}
    </button>
  );
}

export function IconButton({ icon, label, variant = "standard", onClick, disabled, selected, className, ...rest }: Omit<Common, "aria-label"> & {
  icon: string; label: string; variant?: "standard" | "filled" | "tonal" | "outlined"; onClick?: (e: React.MouseEvent) => void; disabled?: boolean; selected?: boolean;
}) {
  return (
    <button {...rest} type="button" className={cx("icon-btn", variant !== "standard" && "icon-btn--" + variant, className)} aria-label={label} title={rest.title ?? label}
      aria-pressed={selected === undefined ? undefined : selected} disabled={disabled} onClick={onClick}>
      <I n={icon} size={18} />
    </button>
  );
}

/* ---------- text fields: label above, hint below (macOS form style) ---------- */
export type FieldEl = HTMLInputElement | HTMLTextAreaElement;
export type TextFieldProps = Common & {
  value: string; onValue: (v: string) => void; label?: string; placeholder?: string; supportingText?: string;
  variant?: "outlined" | "filled"; textarea?: boolean; rows?: number; type?: string; autoFocus?: boolean; disabled?: boolean;
  leadingIcon?: string; prefixText?: string; maxLength?: number;
  onKeyDown?: React.KeyboardEventHandler<HTMLElement>; onBlur?: () => void; onFocus?: () => void;
};
let fieldSeq = 0;
export const TextField = forwardRef<FieldEl | null, TextFieldProps>(function TextField(
  { value, onValue, textarea, rows = 2, type = "text", autoFocus, leadingIcon, onKeyDown, onBlur, onFocus, label, placeholder, supportingText, maxLength, disabled, className, id, style, title, ...rest }, ref,
) {
  const [auto] = useState(() => "f" + ++fieldSeq);
  const fid = id ?? auto;
  const el = useRef<FieldEl | null>(null);
  const setRef = (n: FieldEl | null) => { el.current = n; if (typeof ref === "function") ref(n); else if (ref) ref.current = n; };
  // textareas grow with their text
  useLayoutEffect(() => {
    const t = el.current;
    if (!textarea || !t) return;
    t.style.height = "0px";
    t.style.height = Math.max(t.scrollHeight, rows * 24 + 20) + "px";
  }, [value, textarea, rows]);
  useEffect(() => { if (autoFocus) requestAnimationFrame(() => el.current?.focus()); }, [autoFocus]);
  const common = {
    id: fid, className: "input" + (leadingIcon ? " has-lead" : ""), value, placeholder, disabled, maxLength: maxLength && maxLength > 0 ? maxLength : undefined,
    "aria-label": rest["aria-label"] ?? (label ? undefined : placeholder), "aria-describedby": supportingText ? fid + "-hint" : undefined,
    onChange: (e: React.ChangeEvent<FieldEl>) => onValue(e.target.value), onKeyDown, onBlur, onFocus,
  };
  return (
    <div className={cx("field", className)} style={style} title={title}>
      {label && <label className="field-label" htmlFor={fid}>{label}</label>}
      <div className="field-box">
        {leadingIcon && <span className="field-lead" aria-hidden="true"><I n={leadingIcon} size={18} /></span>}
        {textarea ? <textarea ref={setRef as React.Ref<HTMLTextAreaElement>} rows={rows} {...common} /> : <input ref={setRef as React.Ref<HTMLInputElement>} type={type} {...common} />}
      </div>
      {supportingText && <span className="field-hint" id={fid + "-hint"}>{supportingText}</span>}
    </div>
  );
});

/* ---------- chips ---------- */
export function ChipSet({ children, className, ...rest }: Common & { children: ReactNode; role?: string }) {
  return <div {...rest} role={rest.role ?? "group"} className={cx("chip-row", className)}>{children}</div>;
}
export function FilterChip({ label, selected, onToggle, icon, disabled, className, ...rest }: Common & {
  label: string; selected: boolean; onToggle: () => void; icon?: string; disabled?: boolean;
}) {
  return (
    <button {...rest} type="button" className={cx("chip", selected && "on", className)} aria-pressed={selected} disabled={disabled} onClick={onToggle}>
      {icon && <I n={icon} size={14} />}{label}
    </button>
  );
}
export function AssistChip({ label, icon, onClick, className, ...rest }: Common & { label: string; icon?: string; onClick?: (e: React.MouseEvent) => void }) {
  return (
    <button {...rest} type="button" className={cx("chip", className)} onClick={onClick}>
      {icon && <I n={icon} size={14} />}{label}
    </button>
  );
}

/* ---------- select ---------- */
export function Select({ value, onValue, label, options, className, ...rest }: Common & {
  value: string; onValue: (v: string) => void; label?: string; options: { value: string; label: string }[];
}) {
  return (
    <label className={cx("field", className)}>
      {label && <span className="field-label">{label}</span>}
      <select {...rest} className="input select" value={value} onChange={(e) => onValue(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

/* ---------- menu: a popover anchored to its trigger ---------- */
export type MenuItem = { label: string; icon?: string; selected?: boolean; danger?: boolean; run: () => void } | "divider";
export function Menu({ label, icon = "more_horiz", trigger, items, align = "end" }: {
  label: string; icon?: string; items: MenuItem[]; align?: "start" | "end";
  trigger?: (open: (e: React.MouseEvent) => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    addEventListener("mousedown", close);
    addEventListener("keydown", close);
    return () => { removeEventListener("mousedown", close); removeEventListener("keydown", close); };
  }, [open]);
  const toggle = (e: React.MouseEvent) => { e.stopPropagation(); setOpen((o) => !o); };
  return (
    <span className="menu-wrap" ref={wrap}>
      {trigger ? trigger(toggle) : <IconButton icon={icon} label={label} aria-haspopup="menu" aria-expanded={open} onClick={toggle} />}
      {open && (
        <div className={"menu menu--" + align} role="menu" aria-label={label}>
          {items.map((it, i) =>
            it === "divider" ? <hr key={"d" + i} className="menu-sep" /> : (
              <button key={it.label + i} type="button" role="menuitem" className={cx(it.danger && "danger", it.selected && "on")}
                onClick={(e) => { e.stopPropagation(); setOpen(false); it.run(); }}>
                {it.icon && <I n={it.icon} size={16} />}<span>{it.label}</span>{it.selected && <I n="check" size={14} />}
              </button>
            ),
          )}
        </div>
      )}
    </span>
  );
}

/* ---------- dialog: native <dialog> as a centred sheet ---------- */
export function Dialog({ open, onClose, headline, icon, children, actions, wide, tone }: {
  open: boolean; onClose: () => void; headline: string; icon?: string; children: ReactNode; actions?: ReactNode; wide?: boolean; tone?: "danger";
}) {
  const el = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = el.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={el} className={cx("modal", wide && "wide", tone && "modal--" + tone)} onCancel={(e) => { e.preventDefault(); onClose(); }} aria-labelledby="modal-title">
      <div className="modal-head">
        {icon && <span className="modal-icon" aria-hidden="true"><I n={icon} size={20} /></span>}
        <h2 id="modal-title">{headline}</h2>
        <IconButton icon="close" label="Close" onClick={onClose} />
      </div>
      <div className="modal-body">{children}</div>
      {actions && <div className="modal-actions">{actions}</div>}
    </dialog>
  );
}

/* ---------- progress, tabs, radio, divider ---------- */
export function LinearProgress({ value, className, ...rest }: Common & { value: number }) {
  return (
    <span {...rest} className={cx("progress", className)} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
      <span style={{ width: Math.max(0, Math.min(1, value)) * 100 + "%" }} />
    </span>
  );
}
/* segmented control */
export function Tabs<T extends string>({ value, onValue, tabs, label }: { value: T; onValue: (v: T) => void; tabs: { id: T; label: string; icon?: string }[]; label: string }) {
  return (
    <div className="seg" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={value === t.id} onClick={() => onValue(t.id)}>
          {t.icon && <I n={t.icon} size={16} />}{t.label}
        </button>
      ))}
    </div>
  );
}
export function Radio({ name, value, checked, onCheck, label }: { name: string; value: string; checked: boolean; onCheck: () => void; label: string }) {
  return <input type="radio" className="radio" name={name} value={value} checked={checked} aria-label={label} onChange={onCheck} />;
}
export function Divider() {
  return <hr className="divider" />;
}
/* kept for call sites that used a ripple; HIG uses hover tints from CSS instead */
export function Ripple() {
  return null;
}
